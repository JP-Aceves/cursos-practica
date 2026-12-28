"""Derechos fundamentales: uno a uno y sin hacer la media."""

from pathlib import Path

import yaml

NIVELES = ("bajo", "medio", "alto", "muy alto")


def nivel(probabilidad: int, gravedad: int) -> str:
    """Regla nuestra, prudente: manda el número más alto."""
    if not (1 <= probabilidad <= 4 and 1 <= gravedad <= 4):
        raise ValueError("de 1 a 4")
    return NIVELES[max(probabilidad, gravedad) - 1]


def media(papel) -> float:
    """Lo que no hay que hacer. Está para verlo."""
    todos = [max(d["queda"]) for d in papel["derechos"].values()]
    return sum(todos) / len(todos)


if __name__ == "__main__":
    papel = yaml.safe_load(Path("papeles/eidf.yaml").read_text("utf-8"))
    for derecho, d in papel["derechos"].items():
        print(
            f"{derecho:27} {nivel(*d['antes']):9} -> {nivel(*d['queda'])}"
        )
    print(f"la media diría: {NIVELES[round(media(papel)) - 1]}")
