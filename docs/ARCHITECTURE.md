# Architecture

## Overview

Agora is a small monorepo with three deployable apps:

- **web** (`apps/web`, Next.js): public landing page. Fetches the roster from the engine for display and pings `/` to warm the engine.
- **arena** (`apps/arena`, Vite + React): interactive debate UI. Creates a match, opens an SSE stream, renders turns, and shows the judge verdict.
- **engine** (`apps/engine`, FastAPI): deterministic debate orchestrator. Owns personas, turn sequencing, LLM calls, and judging.

## Debate flow

1. Arena loads roster from `GET /api/match/roster`.
2. User selects fighters and topic; Arena verifies engine readiness (`GET /`) while preparing combat artwork. Render monitors `/health` server-side.
3. Arena creates a match via `POST /api/match/start`.
4. Arena opens `GET /api/stream/{match_id}` (SSE).
5. Engine emits turn events (`turn_start`, `chunk`, `turn_end`) for each turn, then `judge_evaluating` and `match_result`.
6. Arena buffers turns independently of playback. The first text starts the intro. The verdict waits for the final displayed turn and the player's vote.
7. On generation error the engine emits `match_error` and closes the stream. Arena retains received text until reset.

## Engine internals

- `api/routes.py` — match creation + roster.
- `api/stream.py` — SSE stream, one active run per match, cleanup after completion/error.
- `api/health.py` — health/root probes.
- `domain/director.py` — turn order, prompts, turn execution.
- `domain/judge.py` — verdict generation and winner validation.
- `domain/personas.py` — canonical roster/personas.
- `domain/schemas.py` — match/turn/verdict models.
- `infra/llm_client.py` — OpenAI-compatible async client (streaming + structured output).
- `infra/events.py` — SSE event names/payload formatting.

## State model

Matches live in `app.state.matches` in a single worker. Each match is claimed before streaming, then removed after completion, error or disconnect. Unclaimed matches expire after two minutes. A restart loses in-flight matches. Multiple workers would require shared coordination.
