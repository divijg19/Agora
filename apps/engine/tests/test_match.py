import asyncio
import json
import os
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException, Request
from fastapi.testclient import TestClient

os.environ["OPENAI_API_KEY"] = "test"

from api.stream import stream_match
from domain.director import dialogue
from domain.schemas import JudgeVerdict
from infra.llm_client import llm
from main import app

MATCH = dict(
    topic="  Cities and cars  ", fighter_a="economist", fighter_b="philosopher"
)
VERDICT = JudgeVerdict(
    winner_id="economist",
    fighter_a_critique="Clear",
    fighter_b_critique="Abstract",
    punchline_reasoning="Evidence wins",
)


async def words(*args):
    yield "A "
    yield "point."


class MatchTests(unittest.TestCase):
    def setUp(self):
        self.client = self.enterContext(TestClient(app))
        self.addCleanup(app.state.matches.clear)
        self.judge = self.enterContext(
            patch.object(llm, "generate_structured", return_value=VERDICT)
        )

    def start(self):
        response = self.client.post("/api/match/start", json=MATCH)
        self.assertEqual(response.status_code, 200)
        return response.json()["match_id"]

    def test_punchline_stream(self):
        prompts = []

        async def generate(system, user):
            prompts.append((system, user))
            yield "🪙 Costs. [["
            yield "OBJECTION]] [[HIT]] Pay up."

        with patch.object(llm, "stream_generation", generate):
            result = self.client.get("/api/stream/" + self.start())
        self.assertEqual(len(prompts), 6)
        self.assertEqual(["[[HIT]]" in s for s, _ in prompts], [False] * 2 + [True] * 4)
        self.assertNotIn("[[HIT]]", "".join(u for _, u in prompts))
        self.assertNotIn("[[HIT]]", str(self.judge.call_args))
        self.assertNotIn("[[HIT]]", result.text)
        self.assertEqual(result.text.count("event: punchline_start"), 4)
        self.assertEqual(result.text.count('"punchline_start": 10'), 4)
        self.assertEqual(result.text.count('"offset": 10'), 14)
        self.assertEqual(result.text.count("event: callout_start"), 5)
        self.assertEqual(["[[COUNTER]]" in s for s, _ in prompts], [False] + [True] * 5)
        self.assertNotIn(
            "[[OBJECTION]]",
            result.text + str(self.judge.call_args) + "".join(u for _, u in prompts),
        )
        self.judge.assert_awaited_once()

    def test_origins(self):
        origins = json.loads((Path(__file__).parents[1] / "origins.json").read_text())
        for origin, code in [
            (origins["arena"], 200),
            (origins["web"], 200),
            ("https://other.vercel.app", 400),
        ]:
            r = self.client.options(
                "/api/match/start",
                headers={
                    "Origin": origin,
                    "Access-Control-Request-Method": "POST",
                    "Access-Control-Request-Headers": "content-type",
                },
            )
            self.assertEqual(r.status_code, code)
            self.assertEqual(
                r.headers.get("access-control-allow-origin"),
                origin if code == 200 else None,
            )

    def test_validation(self):
        for change, code in [
            ({"fighter_b": "economist"}, 400),
            ({"fighter_a": "unknown"}, 400),
            ({"topic": "    a "}, 422),
            ({"topic": "a" * 151}, 422),
        ]:
            self.assertEqual(
                self.client.post("/api/match/start", json=MATCH | change).status_code,
                code,
            )
        self.assertFalse(app.state.matches)
        mid = self.start()
        self.assertEqual(app.state.matches[mid].topic, "Cities and cars")

    @patch.object(llm, "stream_generation", words)
    def test_full_stream(self):
        path = "/api/stream/" + self.start()
        result = self.client.get(path)
        events = [
            line[7:] for line in result.text.splitlines() if line.startswith("event: ")
        ]
        self.assertEqual(
            events,
            ["turn_start", "chunk", "chunk", "turn_end"] * 6
            + ["judge_evaluating", "match_result"],
        )
        payloads = [
            json.loads(line[6:])
            for line in result.text.splitlines()
            if line.startswith("data: ")
        ]
        self.assertEqual(
            [p["speaker_id"] for p in payloads if "speaker_id" in p],
            [MATCH["fighter_a"], MATCH["fighter_b"]] * 3,
        )
        self.assertEqual(
            [p["intent"] for p in payloads if "intent" in p],
            ["opening", "opening", "counter", "rebuttal", "closing", "closing"],
        )
        self.assertEqual(result.text.count("A point."), 6)
        self.assertEqual(self.client.get(path).status_code, 404)
        self.judge.assert_awaited_once()
        self.assertFalse(app.state.matches)

    @patch.object(llm, "stream_generation", words)
    def test_invalid_winner(self):
        self.judge.return_value = VERDICT.model_copy(update={"winner_id": "doomer"})
        result = self.client.get("/api/stream/" + self.start())
        self.assertIn("event: match_error", result.text)
        self.assertNotIn("event: match_result", result.text)
        self.assertFalse(app.state.matches)

    def test_empty_truncated_and_timeout(self):
        for reason, content in [
            ("stop", "   "),
            ("length", "partial"),
            (None, "partial"),
            ("timeout", ""),
        ]:

            async def chunks():
                if reason == "timeout":
                    raise TimeoutError("private provider details")
                yield SimpleNamespace(
                    choices=[
                        SimpleNamespace(
                            delta=SimpleNamespace(content=content), finish_reason=reason
                        )
                    ]
                )

            response = AsyncMock()
            response.__aiter__.side_effect = chunks
            with patch.object(
                llm.client.chat.completions,
                "create",
                new=AsyncMock(return_value=response),
            ):
                result = self.client.get("/api/stream/" + self.start())
            self.assertIn("event: match_error", result.text)
            self.assertNotIn("event: turn_end", result.text)
            self.assertNotIn("private provider details", result.text)
            response.__aexit__.assert_awaited_once()
            self.assertFalse(app.state.matches)
        self.judge.assert_not_awaited()

    def test_claim_before_iteration_and_disconnect(self):
        async def run(mid):
            request = Request({"type": "http", "app": app})
            stream = await stream_match(request, mid)
            with self.assertRaises(HTTPException) as error:
                await stream_match(request, mid)
            self.assertEqual(error.exception.status_code, 409)
            iterator = stream.body_iterator
            await anext(iterator)
            await iterator.aclose()

        asyncio.run(run(self.start()))
        self.assertFalse(app.state.matches)

    def test_expiry(self):
        with patch("api.routes.PENDING_SECONDS", 0):
            mid = self.start()
        self.assertEqual(self.client.get("/api/stream/" + mid).status_code, 404)


class DialogueTests(unittest.IsolatedAsyncioTestCase):
    async def test_combined_cues(self):
        for markers in ("[[COUNTER]] [[HIT]]", "[[HIT]][[COUNTER]]"):
            text = f"🪙. {markers} Now!"
            for split in range(len(text) + 1):

                async def chunks():
                    yield text[:split]
                    yield text[split:]

                events = [event async for event in dialogue(chunks(), True, True)]
                self.assertEqual(
                    events[-3:],
                    [
                        ("callout", {"kind": "counter", "offset": 4}),
                        ("punchline", 4),
                        ("chunk", "Now!"),
                    ],
                )
                self.assertEqual(
                    "".join(str(v) for k, v in events if k == "chunk"), "🪙. Now!"
                )

    async def test_independent_cues(self):
        for raw, expected in [
            ("[[COUNTER]] First. [[HIT]] Last!", ["callout", "punchline"]),
            ("[[OBJECTION]] First. Second.", ["callout"]),
            ("[[OBJECTION]] First. [[COUNTER]] [[HIT]] Last!", ["punchline"]),
            ("Bad [[COUNTER]] position.", []),
            ("Bad [[OBJ", []),
            ("[[counter]] Wrong case.", []),
        ]:

            async def chunks():
                for char in raw:
                    yield char

            events = [event async for event in dialogue(chunks(), True, True)]
            self.assertEqual([k for k, v in events if k != "chunk"], expected)
            self.assertNotIn("[[", str(events))

    async def test_split_marker(self):
        text = "  Look. [[HIT]]  Again!"
        for split in range(len(text) + 1):

            async def chunks():
                yield text[:split]
                yield text[split:]

            events = [event async for event in dialogue(chunks(), True)]
            self.assertEqual(events[-2:], [("punchline", 6), ("chunk", "Again!")])
            self.assertEqual(
                "".join(str(v) for k, v in events if k == "chunk"), "Look. Again!"
            )

    async def test_ordinary_brackets_keep_streaming(self):
        async def chunks():
            yield "See ["
            yield "the figures]. "
            yield "[[HIT]] Do the math."

        stream = dialogue(chunks(), True)
        self.assertEqual(await anext(stream), ("chunk", "See "))
        self.assertEqual(await anext(stream), ("chunk", "[the figures]. "))
        self.assertEqual(await anext(stream), ("punchline", 19))
        self.assertEqual(await anext(stream), ("chunk", "Do the math."))
        await stream.aclose()

    async def test_no_false_cues(self):
        for text in [
            "Look. [[HIT]]",
            "Look. [[HI",
            "Look. [[HIT Again!",
            "Look. [HIT] Again!",
            "Look [[HIT]] here.",
            "[[HIT]] One! [[HIT]] Two!",
            "[[HIT]] One! Two!",
            "Look [at this].",
        ]:

            async def chunks():
                for char in text:
                    yield char

            events = [item async for item in dialogue(chunks(), True)]
            self.assertTrue(all(k == "chunk" for k, _ in events))
            clean = "".join(str(v) for _, v in events)
            self.assertNotIn("[HI", clean)
            self.assertIn(text.split()[0].replace("[[HIT]]", ""), clean)
