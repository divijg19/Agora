# Deployment

All three projects track `main`. CI runs on pull requests, pushes to `main` and manual dispatch. A successful PR check alone does not verify the merge commit.

| Service       | Root          | Runtime              | Production origin               |
| ------------- | ------------- | -------------------- | ------------------------------- |
| `agora-web`   | `apps/web`    | Vercel Next.js       | https://agora-home.vercel.app   |
| `agora-arena` | `apps/arena`  | Vercel Vite (`dist`) | https://agora-arena.vercel.app  |
| `Agora`       | `apps/engine` | Render Docker        | https://agora-v1fp.onrender.com |

## Configuration

- Both Vercel projects need access to files outside the project root. Build with `bun run build`. No public environment variables are required.
- Render: use `./Dockerfile`, context `.`, health path `/health`, one instance, one worker and automatic deployment after checks pass. Set `OPENAI_API_KEY` to a Groq API key. Render supplies `PORT` and `RENDER_GIT_COMMIT`.
- [Public origins](../apps/engine/origins.json) are shared by the frontends and engine CORS policy. Update them together if a domain changes. Preview origins are excluded. CORS controls browser access; configure provider spend limits for this public service.
- Only `OPENAI_API_KEY` is required. Legacy settings (`VITE_ENGINE_URL`, `NEXT_PUBLIC_ENGINE_URL`, `NEXT_PUBLIC_ARENA_URL`, `CORS_ORIGINS`, `OPENAI_BASE_URL`, `LLM_MODEL`, `LLM_TIMEOUT_SECONDS`) are ignored by the current release and can be removed. Restore legacy values only if rolling back to an older build.

## Release verification

1. Confirm all checks on the merged SHA. Compare both Vercel deployments and the Render live commit to it. Inspect Render events if deployment is skipped.
2. Check `/health` for version and commit. This endpoint tests process availability only.
3. Open Arena from the landing page. Verify the roster, match start and a single event stream. Confirm six **nonempty** turns, pause/resume, manual and automatic advance, voting, verdict and transcript. This uses live provider quota.
4. Check an offline reload and retry. Review sanitized `match.failed` logs for stage, provider status and completed turn count. An SSE HTTP 200 alone cannot verify generation.
5. Tag only after merge and successful verification. If a rollout fails, restore the previous working deployments and their configuration.
