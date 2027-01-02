import asyncio
import uuid

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from domain.personas import ROSTER
from domain.schemas import MatchState

router = APIRouter()
MAX_MATCHES = 128
PENDING_SECONDS = 120


class StartMatchRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    topic: str = Field(
        ..., min_length=5, max_length=150, description="The debate topic"
    )
    fighter_a: str
    fighter_b: str


@router.post("/start")
async def start_match(request: Request, payload: StartMatchRequest):
    if payload.fighter_a not in ROSTER or payload.fighter_b not in ROSTER:
        raise HTTPException(status_code=400, detail="Invalid fighter ID.")
    if payload.fighter_a == payload.fighter_b:
        raise HTTPException(status_code=400, detail="Fighters must be different.")

    matches = request.app.state.matches
    if len(matches) >= MAX_MATCHES:
        raise HTTPException(status_code=503, detail="Arena busy. Try again shortly.")

    match_id = str(uuid.uuid4())
    new_match = MatchState(
        match_id=match_id,
        topic=payload.topic,
        fighter_a=payload.fighter_a,
        fighter_b=payload.fighter_b,
    )

    matches[match_id] = new_match

    def expire_pending():
        state = matches.get(match_id)
        if state and state.status == "initialized":
            matches.pop(match_id)

    asyncio.get_running_loop().call_later(PENDING_SECONDS, expire_pending)

    return {"message": "Match initialized", "match_id": match_id}


@router.get("/roster")
async def get_roster():
    return {"roster": [persona.model_dump() for persona in ROSTER.values()]}
