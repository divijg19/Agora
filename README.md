# `Agora`
> Where ideas fight

[Meet the fighters](https://agora-home.vercel.app/#roster) · [Enter the arena](https://agora-arena.vercel.app)
**Two AI fighters. Six turns. One verdict.**

Should cities ban cars? Put the Economist up against the Philosopher. Or let the Technologist defend the future against the Doomer.

Choose a topic, follow the arguments as they arrive, and cast your vote before the judge reveals the winner. Step through each exchange yourself or switch to automatic playback. After the verdict, review the full transcript.

No account required. Matches are temporary, so review the debate before leaving the arena. Topics and generated arguments are sent to Groq for generation and judging.

## Run your own arena

With Bun, uv and Python 3.12 installed, copy `apps/engine/.env.example` to `apps/engine/.env` and set `OPENAI_API_KEY` to a Groq API key. Run `bun install --frozen-lockfile` and `bun run dev`, then open [the local arena](http://localhost:3000).

[Development](docs/DEVELOPMENT.md) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Deployment](docs/DEPLOYMENT.md)
