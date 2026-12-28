"""Mide un buscador con preguntas de respuesta conocida."""

import json
from collections import defaultdict
from collections.abc import Callable, Sequence
from pathlib import Path
from statistics import mean
from typing import NamedTuple

from pydantic import BaseModel


class Pregunta(BaseModel):
    id: str
    pregunta: str
    tipo: str
    relevantes: list[str]
    respuesta: str
    parte: str


class Nota(NamedTuple):
    recall: float
    mrr: float
    preguntas: int


def leer_preguntas(ruta: Path, parte: str | None = None) -> list[Pregunta]:
    todas = [Pregunta.model_validate(json.loads(linea)) for linea in ruta.read_text().splitlines()]
    return [p for p in todas if p.relevantes and parte in (None, p.parte)]


def recall(relevantes: Sequence[str], devueltos: Sequence[str], k: int) -> float:
    """De lo que había que encontrar, qué parte está entre los k primeros."""
    return len(set(devueltos[:k]) & set(relevantes)) / len(relevantes)


def precision(relevantes: Sequence[str], devueltos: Sequence[str], k: int) -> float:
    """De los k primeros, qué parte sirve."""
    return len(set(devueltos[:k]) & set(relevantes)) / k


def inverso(relevantes: Sequence[str], devueltos: Sequence[str]) -> float:
    """1 si el primero acierta, 1/2 si es el segundo, 0 si no aparece."""
    return next((1 / n for n, d in enumerate(devueltos, 1) if d in relevantes), 0.0)


def medir(preguntas: Sequence[Pregunta], buscar: Callable[[str], list[str]], k: int = 5) -> dict[str, Nota]:
    notas: defaultdict[str, list[tuple[float, float]]] = defaultdict(list)
    for p in preguntas:
        ids = buscar(p.pregunta)
        nota = recall(p.relevantes, ids, k), inverso(p.relevantes, ids[:k])
        notas["todas"].append(nota)
        notas[p.tipo].append(nota)
    return {t: Nota(mean(r for r, _ in v), mean(m for _, m in v), len(v)) for t, v in notas.items()}


def tabla(resultado: dict[str, Nota]) -> str:
    return "\n".join(f"{t:<12} {n.preguntas:>3}  recall@5 {n.recall:.2f}  MRR {n.mrr:.2f}" for t, n in resultado.items())
