from fastapi import APIRouter, HTTPException, Request
from sse_starlette.sse import EventSourceResponse

from domain.director import execute_turn
from domain.judge import evaluate_match
from infra.events import ArenaEvent, format_sse

router = APIRouter()


@router.get("/{match_id}")
async def stream_match(request: Request, match_id: str):
    matches = request.app.state.matches
    state = matches.get(match_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Match not found.")

    if state.status in {"active", "judging"}:
        raise HTTPException(status_code=409, detail="Match is already streaming.")
    if state.status in {"completed", "error"}:
        raise HTTPException(status_code=409, detail="Match is no longer available.")

    async def event_publisher():
        try:
            while state.current_turn_count < state.max_turns:
                if await request.is_disconnected():
                    return
                async for event_type, data in execute_turn(state):
                    if await request.is_disconnected():
                        return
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
                    elif event_type == "end":
                        yield format_sse(ArenaEvent.TURN_END, {"text": data})

            if await request.is_disconnected():
                return

            state.status = "judging"
            yield format_sse(ArenaEvent.JUDGE_EVALUATING, {})

            verdict = await evaluate_match(state)
            state.status = "completed"
            yield format_sse(ArenaEvent.MATCH_RESULT, verdict.model_dump())
        except Exception:
            state.status = "error"
            yield format_sse(
                ArenaEvent.MATCH_ERROR,
                {"message": "The arena engine encountered an error."},
            )
        finally:
            # Prevent unbounded in-memory growth; completed/errored matches are not reusable.
            matches.pop(match_id, None)

    return EventSourceResponse(event_publisher())

