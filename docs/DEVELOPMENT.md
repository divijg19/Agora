# Development

## Prerequisites

- Bun (workspace/package management)
- Python 3.12+
- uv

## Install

```bash
bun install
cd apps/engine && uv sync --locked
```

## Run locally

```bash
# engine
cd apps/engine
uv run uvicorn main:app --reload --port 8000

# arena (Vite)
cd apps/arena
bun run dev

# web (Next.js)
cd apps/web
bun run dev
```

Or from root: `bun run dev` (runs engine + arena + web).

## Checks

```bash
# frontend
bun run type
bunx biome check .

# engine
cd apps/engine
uv run ruff check .
uv run ty check .
```

## Notes

- Root `package.json` version is the release source of truth.
- Lint/format scripts in app packages are write-mode for local use; CI uses non-mutating checks.
