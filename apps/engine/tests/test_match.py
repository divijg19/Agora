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
