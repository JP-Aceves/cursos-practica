FROM python:3.13
WORKDIR /app
COPY . .
RUN pip install uv && uv sync --all-extras
CMD uv run python -m compas.entrenar
