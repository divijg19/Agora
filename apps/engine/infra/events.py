import json
from enum import StrEnum
from typing import Any


class ArenaEvent(StrEnum):
    TURN_START = "turn_start"
    CALLOUT_START = "callout_start"
    PUNCHLINE_START = "punchline_start"
    CHUNK = "chunk"
    TURN_END = "turn_end"
    JUDGE_EVALUATING = "judge_evaluating"
    MATCH_RESULT = "match_result"
    MATCH_ERROR = "match_error"


def format_sse(event: ArenaEvent, data: dict[str, Any]) -> dict[str, Any]:
    """Format data into an sse-starlette compliant dictionary."""
    return {"event": event.value, "data": json.dumps(data)}
