# Agora Engine

FastAPI service that runs Agora debates.

## Run

```bash
cp -n .env.example .env
# Set OPENAI_API_KEY to your Groq key before starting the engine.
uv sync --locked
uv run uvicorn main:app --reload --port 8000
```

## Endpoints

- `GET /`
- `GET /health`
- `GET /api/match/roster`
- `POST /api/match/start`
- `GET /api/stream/{match_id}` (SSE)

See the [API reference](../../docs/API.md) for payloads and event details.
