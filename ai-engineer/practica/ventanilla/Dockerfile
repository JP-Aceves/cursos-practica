# syntax=docker/dockerfile:1
# Para producción, fija las dos bases por su huella: python:3.14-slim@sha256:...
FROM python:3.14-slim AS taller
COPY --from=astral/uv:0.14.0 /uv /bin/uv
ENV UV_NO_DEV=1 UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-install-project

FROM python:3.14-slim
RUN useradd --uid 10001 --no-create-home app
WORKDIR /app
# Las librerías cambian poco; el código, todos los días. Por eso van en dos capas y en este orden.
COPY --from=taller /app/.venv .venv
COPY src ./src
ENV PATH="/app/.venv/bin:$PATH" PYTHONPATH=/app/src PYTHONUNBUFFERED=1
USER app
CMD ["sh", "-c", "exec uvicorn ventanilla.api.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
