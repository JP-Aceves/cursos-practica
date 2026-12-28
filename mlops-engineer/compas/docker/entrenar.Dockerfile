# syntax=docker/dockerfile:1
FROM python:3.13-slim AS obra
RUN pip install --no-cache-dir uv==0.11.32
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

FROM python:3.13-slim
RUN useradd --uid 10001 --create-home compas
WORKDIR /trabajo
RUN chown compas /trabajo
COPY --from=obra /app/.venv /app/.venv
COPY src /app/src
COPY params.yaml ./
ENV PATH=/app/.venv/bin:$PATH PYTHONPATH=/app/src PYTHONUNBUFFERED=1
USER compas
ENTRYPOINT ["python", "-m"]
CMD ["compas.entrenar"]
