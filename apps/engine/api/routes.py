import uuid

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from domain.personas import ROSTER
from domain.schemas import MatchState

router = APIRouter()


class StartMatchRequest(BaseModel):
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

    topic = payload.topic.strip()
    if len(topic) < 5:
        raise HTTPException(status_code=400, detail="Topic must be at least 5 characters.")

    match_id = str(uuid.uuid4())
    new_match = MatchState(
        match_id=match_id,
        topic=topic,
        fighter_a=payload.fighter_a,
        fighter_b=payload.fighter_b,
    )

    request.app.state.matches[match_id] = new_match

    return {"message": "Match initialized", "match_id": match_id}


@router.get("/roster")
async def get_roster():
    return {"roster": [persona.model_dump() for persona in ROSTER.values()]}

