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
5. Engine emits turn events (`turn_start`, `chunk`, optional `callout_start` before a marked sentence, optional `punchline_start` before the final sentence, `turn_end`) for each turn, then `judge_evaluating` and `match_result`.
6. Arena buffers turns independently of playback. The first text starts the intro. The verdict waits for the final displayed turn and the player's vote.
7. On generation error the engine emits `match_error` and closes the stream. Arena retains the partial transcript until a retry starts a new match or the player returns to setup. Both paths preserve the selected fighters, topic and playback mode.

## Arena artwork

Setup, combat and retries share one set of decoded stage images. The active board mounts the three prepared canvases and detaches them on cleanup. A weak map ties the painted layers to that image set. If layer loading fails, the full arena image remains the fallback.

The browser keeps up to eight successfully decoded sprites for the four fighters and their two poses. Failed loads remain retryable. The dialogue follows new lines while the reader stays at the bottom.

## Punchlines and momentum

After the opening pair, each generation can mark one final sentence. The director validates the marked text and strips the marker before storing the turn. It sends a cue immediately before the cleaned sentence. A complete match still uses six fighter generations and one verdict request.

From the second turn, a fighter may mark one sentence with [[COUNTER]] or [[OBJECTION]]. Its first character triggers the floating word and pointing lunge independently of any hit. Unmarked replies have no callout, regardless of intent.

The first visible character of a punchline triggers the highlight and the opponent's reaction. The speaker holds the lit pointing pose through the exchange. On impact the opponent flashes red and shakes under an amber BAM! on replies or a larger red-and-gold POW! on closings. Each fighter has a separate area for these effects above the sprite.

The HUD derives momentum from playback progress. Each completed argument adds 10 percentage points to its speaker and each visible punchline adds 35, capped at 100. At full charge MAX! springs out beside the orb, leaving a gold rim and the numeric reading visible. The verdict depends only on the debate.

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
