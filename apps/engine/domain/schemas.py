from enum import Enum

from pydantic import BaseModel


class TurnIntent(str, Enum):
    OPENING = "opening"
    COUNTER = "counter"
    REBUTTAL = "rebuttal"
    CLOSING = "closing"


class DebateTurn(BaseModel):
    speaker_id: str
    text: str
    intent: TurnIntent


class JudgeVerdict(BaseModel):
    winner_id: str
    fighter_a_critique: str
    fighter_b_critique: str
    punchline_reasoning: str


class MatchState(BaseModel):
    match_id: str
    topic: str
    fighter_a: str
    fighter_b: str
    turns: list[DebateTurn] = []
    current_turn_count: int = 0
    max_turns: int = 6
    status: str = "initialized"  # initialized, active, judging, completed, error

