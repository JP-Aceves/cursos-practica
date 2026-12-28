"""La estadística del módulo, sin librerías: márgenes, intentos repetidos y comparar dos versiones."""

from collections.abc import Sequence
from math import comb, sqrt
from typing import NamedTuple


class Margen(NamedTuple):
    tasa: float
    desde: float
    hasta: float

    def __str__(self) -> str:
        return f"{self.tasa:.2f} (entre {self.desde:.2f} y {self.hasta:.2f})"


def wilson(aciertos: int, casos: int, z: float = 1.96) -> Margen:
    """La tasa y el margen en el que caería 95 de cada 100 veces."""
    if casos == 0:
        return Margen(0.0, 0.0, 1.0)
    p, base = aciertos / casos, 1 + z**2 / casos
    centro = (p + z**2 / (2 * casos)) / base
    ancho = z * sqrt(p * (1 - p) / casos + z**2 / (4 * casos**2)) / base
    return Margen(p, max(0.0, centro - ancho), min(1.0, centro + ancho))


def alguna_vez(intentos: int, aciertos: int, k: int) -> float:
    """pass@k: acertar al menos una de k, estimado con los intentos que ya tienes."""
    return 1 - comb(intentos - aciertos, k) / comb(intentos, k)


def siempre(intentos: int, aciertos: int, k: int) -> float:
    """pass^k: acertar las k."""
    return comb(aciertos, k) / comb(intentos, k)


class Pares(NamedTuple):
    gana: int
    pierde: int
    azar: float


def comparar(antes: Sequence[bool], despues: Sequence[bool]) -> Pares:
    """Prueba de McNemar exacta: solo cuentan los casos en los que las dos versiones no coinciden."""
    gana = sum(d and not a for a, d in zip(antes, despues, strict=True))
    pierde = sum(a and not d for a, d in zip(antes, despues, strict=True))
    n = gana + pierde
    if n == 0:
        return Pares(0, 0, 1.0)
    cola = sum(comb(n, i) for i in range(min(gana, pierde) + 1)) / 2**n
    return Pares(gana, pierde, min(1.0, 2 * cola))


def tasa_corregida(bruta: float, caza: float, respeta: float) -> float:
    """Lo que hay de verdad, a partir de lo que dice un juez que se equivoca (Rogan y Gladen)."""
    if caza + respeta <= 1:
        raise ValueError("este juez no distingue: acierta lo mismo que una moneda")
    return min(1.0, max(0.0, (bruta + respeta - 1) / (caza + respeta - 1)))
