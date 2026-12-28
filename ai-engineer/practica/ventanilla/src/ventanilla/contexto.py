"""Decide qué documentos entran en el prompt sin pasarse del presupuesto."""

from collections.abc import Callable, Sequence
from typing import NamedTuple


class Documento(NamedTuple):
    nombre: str
    texto: str


def aproximar(texto: str) -> int:
    """Tokens a ojo: uno por cada tres letras. Tira por lo alto a propósito."""
    return len(texto) // 3 + 1


def elegir(documentos: Sequence[Documento], presupuesto: int,
           contar: Callable[[str], int] = aproximar) -> tuple[list[Documento], list[str]]:
    """Coge los documentos en orden, del más útil al menos. Devuelve también los que se quedan fuera."""
    dentro: list[Documento] = []
    fuera: list[str] = []
    for d in documentos:
        tokens = contar(d.texto)
        if tokens <= presupuesto:
            dentro.append(d)
            presupuesto -= tokens
        else:
            fuera.append(d.nombre)
    return dentro, fuera
