# syntax=docker/dockerfile:1
FROM python:3.13-slim AS obra
RUN pip install --no-cache-dir uv==0.11.32
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --extra api --no-install-project

FROM python:3.13-slim
RUN useradd --uid 10001 --create-home compas
WORKDIR /trabajo
COPY --from=obra /app/.venv /app/.venv
COPY src /app/src
ENV PATH=/app/.venv/bin:$PATH PYTHONPATH=/app/src PYTHONUNBUFFERED=1
USER 10001
EXPOSE 8000
CMD ["uvicorn", "compas.api:app", "--host", "0.0.0.0", "--port", "8000"]
