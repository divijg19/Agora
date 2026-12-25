# Agora Engine

FastAPI service that runs Agora debates.

## Run

```bash
cp .env.example .env
uv sync --locked
uv run uvicorn main:app --reload --port 8000
```

## Endpoints

- `GET /health`
- `GET /api/match/roster`
- `POST /api/match/start`
- `GET /api/stream/{match_id}` (SSE)

See [`../../docs/api.md`](../../docs/api.md) for payloads and event details.
