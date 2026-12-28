"""Lo que cuesta una llamada. Los precios se copian de la página oficial, con su fecha."""

from anthropic.types import Usage

# USD por millón de tokens, 22 dic 2026. claude-haiku-5-5: prompts de hasta 100.000 tokens.
PRECIOS = {
    "claude-opus-5-6": {"entrada": 4.0, "escribir": 5.0, "leer": 0.20, "salida": 20.0},
    "claude-sonnet-5-6": {"entrada": 2.0, "escribir": 2.5, "leer": 0.10, "salida": 10.0},
    "claude-haiku-5-5": {"entrada": 0.10, "escribir": 0.125, "leer": 0.01, "salida": 0.50},
}


def coste(modelo: str, uso: Usage, lote: bool = False) -> float:
    """USD de una llamada a Claude, con la caché de cinco minutos."""
    p = PRECIOS[modelo]
    usd = (
        uso.input_tokens * p["entrada"]
        + (uso.cache_creation_input_tokens or 0) * p["escribir"]
        + (uso.cache_read_input_tokens or 0) * p["leer"]
        + uso.output_tokens * p["salida"]
    ) / 1_000_000
    return usd / 2 if lote else usd
