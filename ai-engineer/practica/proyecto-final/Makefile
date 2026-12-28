# Una orden que lo comprueba todo. La usan la CI, tu asistente y tú.
comprobar:
	uv run ruff check .
	uv run mypy src
	uv run pytest -q
	uv run python -m proyecto.puerta
