FROM docker.io/library/python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /bin/uv

WORKDIR /app

COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-cache

# Keep source readable by the runtime user even with a restrictive checkout umask.
COPY --chmod=u=rwX,go=rX . .

ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
USER 65534:65534
EXPOSE 8000

CMD ["sh", "-c", "exec .venv/bin/uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]

