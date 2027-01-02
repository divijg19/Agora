# Development

Use Node.js 24, Bun 1.5, Python 3.12 and uv. From the repository root:

```sh
bun install --frozen-lockfile
uv sync --project apps/engine --locked
```

Copy `apps/engine/.env.example` to `apps/engine/.env` if the file doesn't already exist. Set `OPENAI_API_KEY` to a Groq key. Start everything with `bun run dev`, or use `dev:web` (3001), `dev:arena` (3000) and `dev:engine` (8000) separately. Development clients use localhost. Production builds use the public domains, including when previewed locally.

```sh
bun run qa
bunx biome check shared tests package.json
bun run --filter arena build
bunx playwright install chromium webkit --only-shell
bun run test:browser
bun run --filter web build
docker build -t agora-engine apps/engine
```

The browser suite uses Node’s native TypeScript support. Both local QA and browser CI typecheck the shared contracts and tests.

The engine lockfile includes Ruff and ty for local QA and CI. `bun run test` runs Bun and Python tests without provider access. `bun run format` writes frontend fixes. Tests exercise the actual FastAPI routes with mocked model responses.

Root `package.json` owns the release version. Mirror it in `apps/engine/pyproject.toml` and run `uv lock --project apps/engine`. CI checks the mirror because the Docker build only receives `apps/engine`.
