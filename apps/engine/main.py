import os
from typing import Any, cast

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware import Middleware

from api.health import router as health_router
from api.routes import router as api_router
from api.stream import router as stream_router

APP_VERSION = "0.9.0"


def _cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "")
    if raw.strip():
        return [origin.strip() for origin in raw.split(",") if origin.strip()]
    return [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ]


app = FastAPI(
    title="Agora Engine",
    version=APP_VERSION,
    middleware=[
        Middleware(
            cast(Any, CORSMiddleware),
            allow_origins=_cors_origins(),
            allow_credentials=False,
            allow_methods=["*"],
            allow_headers=["*"],
        )
    ],
)

app.include_router(health_router)
app.include_router(api_router, prefix="/api/match")
app.include_router(stream_router, prefix="/api/stream")

app.state.matches = {}

