# Deployment

Agora runs as three deployments:

- **Web**: Vercel project rooted at `apps/web`
- **Arena**: Vercel project rooted at `apps/arena`
- **Engine**: Render web service rooted at `apps/engine` (Docker)

## Engine (Render)

- Build: Docker (`apps/engine/Dockerfile`)
- Health check: `GET /health`
- Env vars:
  - `OPENAI_API_KEY`
  - `OPENAI_BASE_URL` (OpenAI-compatible endpoint)
  - `LLM_MODEL`
  - `LLM_TIMEOUT_SECONDS` (optional, default 60)
  - `CORS_ORIGINS` (comma-separated; include deployed web + arena origins)

## Arena (Vercel)

- Root directory: `apps/arena`
- Build command: `bun run build`
- Output: Vite default (`dist`)
- Env vars:
  - `VITE_ENGINE_URL` = deployed engine URL (e.g. `https://agora-engine.onrender.com`)

## Web (Vercel)

- Root directory: `apps/web`
- Build command: `bun run build`
- Env vars:
  - `NEXT_PUBLIC_ENGINE_URL` = deployed engine URL
  - `NEXT_PUBLIC_ARENA_URL` = deployed arena URL

## Release

- Version source of truth: root `package.json`.
- Tag `v0.9.0` on `main` after merge.
