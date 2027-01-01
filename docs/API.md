# API

Base URL: engine root (local `http://localhost:8000`).

## Health

- `GET /health` → `{ "status": "ok", "system": "agora_engine", "version": "0.10.14", "commit": null }` (`commit` is the Render Git SHA when available)
- `GET /` → same payload. Browser clients use this for readiness probes; Render checks `/health` server-side.

## Roster

- `GET /api/match/roster`

Response:

```json
{
  "roster": [
    {
      "id": "economist",
      "name": "The Economist",
      "tagline": "...",
      "voice": "...",
      "strategy": "...",
      "weakness": "...",
      "color": "bg-blue-600",
      "animations": {
        "idle": "...",
        "pointing": "...",
        "attack": "...",
        "stun": "...",
        "special": "..."
      }
    }
  ]
}
```

## Start match

- `POST /api/match/start`

```json
{
  "topic": "Is AI dangerous?",
  "fighter_a": "economist",
  "fighter_b": "philosopher"
}
```

Rules:

- `topic` length 5–150 after trimming whitespace
- fighters must exist in roster
- fighters must be different

Response:

```json
{ "message": "Match initialized", "match_id": "<uuid>" }
```

## Stream match (SSE)

- `GET /api/stream/{match_id}`

Events:

- `turn_start` — `{ "speaker_id": string, "intent": "opening"|"counter"|"rebuttal"|"closing" }`
- `chunk` — `{ "text": string }`
- Optional `callout_start` — `{ "kind": "counter"|"objection", "offset": number }` before a marked sentence on replies 2–6
- Optional `punchline_start` — `{ "offset": number }` immediately before the marked chunk
- `turn_end` — `{ "text": string, "punchline_start"?: number, "callout"?: { "kind": "counter"|"objection", "offset": number } }`
- `judge_evaluating` — `{}`
- `match_result` — `{ "winner_id": string, "fighter_a_critique": string, "fighter_b_critique": string, "punchline_reasoning": string }`
- `match_error` — `{ "message": string }`

A match alternates A/B through opening, opening, counter, rebuttal, closing and closing before judging. Turns 3–6 can mark one final sentence. A callout and punchline can share the same sentence. All offsets count UTF-16 code units in the clean turn text. Unmarked turns omit both fields. Clients can ignore these hints. The judge and later speakers receive only the clean text.

Notes:

- Retrying starts a new match with the same setup and a new ID.
- Active matches return `409` to duplicate consumers. Expired, unknown or removed matches return `404`.
- Pending matches expire after 120 seconds. Start returns `503` when 128 matches are reserved or active.
- Matches are removed from memory after the stream ends.
