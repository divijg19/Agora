# Agora

**Where ideas fight.**

Agora is a live AI debate arena. Pick two fighters, set a topic, and watch a structured, turn-based duel unfold — then get a verdict.

## What it does

- **Pick fighters**: distinct personas with a voice, strategy, and weakness.
- **Set the topic**: any question worth arguing.
- **Watch it play out**: turn-based debate streamed live from the engine.
- **Get the call**: an AI judge scores the duel and declares a winner.

## Apps

| App | Role | Default local URL |
| --- | --- | --- |
| `apps/web` | Landing page | `http://localhost:3001` |
| `apps/arena` | Debate arena UI | `http://localhost:3000` |
| `apps/engine` | FastAPI debate engine (SSE) | `http://localhost:8000` |

## Quick start

```bash
# install JS deps
bun install

# run engine (separate terminal)
cd apps/engine
uv sync --locked
uv run uvicorn main:app --reload --port 8000

# run web + arena (from repo root)
bun run dev:web
bun run dev:arena
```

## Configuration

Copy the env examples and set values:

- `apps/engine/.env.example` → `apps/engine/.env`
- `apps/arena/.env.example` → `apps/arena/.env.local`
- `apps/web/.env.example` → `apps/web/.env.local`

See [`docs/deployment.md`](./docs/deployment.md) for Vercel/Render setup.

## Quality

```bash
bun run type
bunx biome check .
cd apps/engine && uv run ruff check . && uv run ty check .
```

CI runs the same checks on pull requests (`.github/workflows/ci.yml`).

## Docs

- [Architecture](./docs/architecture.md)
- [Development](./docs/development.md)
- [Deployment](./docs/deployment.md)
- [API](./docs/api.md)

## License

No license file is currently included.
