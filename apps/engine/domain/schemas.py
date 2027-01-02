from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field


class TurnIntent(StrEnum):
    OPENING = "opening"
    COUNTER = "counter"
    REBUTTAL = "rebuttal"
    CLOSING = "closing"


class DebateTurn(BaseModel):
    speaker_id: str
    text: str
    intent: TurnIntent


class JudgeVerdict(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, str_min_length=1)
    winner_id: str
    fighter_a_critique: str
    fighter_b_critique: str
    punchline_reasoning: str


class MatchState(BaseModel):
    match_id: str
    topic: str
    fighter_a: str
    fighter_b: str
    turns: list[DebateTurn] = Field(default_factory=list)

    @property
    def current_turn_count(self) -> int:
        return len(self.turns)

    max_turns: int = 6
    status: str = "initialized"  # initialized, active, judging, completed, error
