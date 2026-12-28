# Se construye desde la carpeta de arriba: docker build -f servicio/Dockerfile -t cierzo .
FROM python:3.14-slim AS piezas
COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /bin/uv
WORKDIR /app
COPY servicio/pyproject.toml servicio/uv.lock ./
RUN uv sync --locked --no-dev

FROM python:3.14-slim
RUN useradd --system --uid 10001 cierzo
WORKDIR /app
COPY --from=piezas /app/.venv .venv
COPY api.py ./
COPY modelos/produccion modelos/produccion
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1 ORT_DISABLE_TELEMETRY=1
USER cierzo
EXPOSE 8000
HEALTHCHECK CMD python -c "import urllib.request as u; u.urlopen('http://localhost:8000/salud', timeout=2)"
CMD ["uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8000"]
