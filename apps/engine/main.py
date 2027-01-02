import json
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.health import APP_VERSION
from api.health import router as health_router
from api.routes import router as api_router
from api.stream import router as stream_router


def _cors_origins() -> list[str]:
    origins = json.loads(Path(__file__).with_name("origins.json").read_text())
    return [
        origins["arena"],
        origins["web"],
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ]


app = FastAPI(title="Agora Engine", version=APP_VERSION)
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_methods=["GET", "HEAD", "POST"],
    allow_headers=["Content-Type"],
)

app.include_router(health_router)
app.include_router(api_router, prefix="/api/match")
app.include_router(stream_router, prefix="/api/stream")

app.state.matches = {}
