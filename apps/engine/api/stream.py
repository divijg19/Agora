import asyncio
import logging

from fastapi import APIRouter, HTTPException, Request
from openai import RateLimitError
from sse_starlette.sse import EventSourceResponse

from domain.director import execute_turn
from domain.judge import evaluate_match
from infra.events import ArenaEvent, format_sse

router = APIRouter()
logger = logging.getLogger("uvicorn.error")


@router.get("/{match_id}")
async def stream_match(request: Request, match_id: str):
    matches = request.app.state.matches
    state = matches.get(match_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Match not found.")

    if state.status != "initialized":
        raise HTTPException(status_code=409, detail="Match is already streaming.")
    # Claim before returning the response: the generator starts later.
    state.status = "active"
    logger.info("stream.connected match=%s", match_id)

    async def event_publisher():
        try:
            while state.current_turn_count < state.max_turns:
                metadata = {}
                # EventSourceResponse owns the ASGI disconnect listener.
                async for event_type, data in execute_turn(state):
                    if event_type == "start":
                        yield format_sse(
                            ArenaEvent.TURN_START,
                            {
                                "speaker_id": data["speaker_id"],
                                "intent": data["intent"],
                            },
                        )
                    elif event_type == "chunk":
                        yield format_sse(ArenaEvent.CHUNK, {"text": data})
                    elif event_type == "callout":
                        metadata["callout"] = data
                        yield format_sse(ArenaEvent.CALLOUT_START, data)
                    elif event_type == "punchline":
                        metadata["punchline_start"] = data
                        yield format_sse(ArenaEvent.PUNCHLINE_START, {"offset": data})
                    elif event_type == "end":
                        yield format_sse(
                            ArenaEvent.TURN_END, {"text": data, **metadata}
                        )

            state.status = "judging"
            yield format_sse(ArenaEvent.JUDGE_EVALUATING, {})

            async with asyncio.timeout(70):
                verdict = await evaluate_match(state)
            state.status = "completed"
            yield format_sse(ArenaEvent.MATCH_RESULT, verdict.model_dump())
        except Exception as exc:
            stage = state.status
            logger.error(
                "match.failed match=%s stage=%s turns=%d error=%s status=%s",
                match_id,
                stage,
                state.current_turn_count,
                type(exc).__name__,
                getattr(exc, "status_code", None),
            )
            state.status = "error"
            yield format_sse(
                ArenaEvent.MATCH_ERROR,
                {
                    "message": "The AI provider is busy. Please try again in a minute."
                    if isinstance(exc, RateLimitError)
                    else "The judge could not deliver a verdict."
                    if stage == "judging"
                    else "The fighter could not finish this turn."
                },
            )
        finally:
            # Prevent unbounded in-memory growth; completed/errored matches are not reusable.
            matches.pop(match_id, None)
            logger.info(
                "stream.closed match=%s stage=%s turns=%d",
                match_id,
                state.status,
                state.current_turn_count,
            )

    return EventSourceResponse(event_publisher())
