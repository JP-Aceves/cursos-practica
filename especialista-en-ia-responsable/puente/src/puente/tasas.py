"""Una tasa nunca va sola: va con su intervalo."""

from math import sqrt

import numpy as np


def wilson(exitos: int, total: int, z=1.96) -> tuple[float, float, float]:
    if total == 0:
        raise ValueError("Sin casos no hay tasa")
    p = exitos / total
    base = 1 + z**2 / total
    centro = (p + z**2 / (2 * total)) / base
    ancho = z * sqrt(p * (1 - p) / total + z**2 / (4 * total**2)) / base
    return p, max(0.0, centro - ancho), min(1.0, centro + ancho)


def escrita(exitos: int, total: int) -> str:
    p, bajo, alto = wilson(int(exitos), int(total))
    return f"{p:.1%} ({bajo:.1%} a {alto:.1%}, n={total})"


def remuestreo(tabla, cuenta, veces=1000, semilla=0):
    """Intervalo de cualquier cuenta, sacando personas al azar."""
    rng = np.random.default_rng(semilla)
    por = {p: i for p, i in tabla.groupby("persona").indices.items()}
    gente = np.array(list(por))
    salen = []
    for _ in range(veces):
        elegidas = rng.choice(gente, len(gente))
        filas = np.concatenate([por[p] for p in elegidas])
        salen.append(cuenta(tabla.iloc[filas]))
    return np.percentile(salen, [2.5, 97.5])


def permutacion(marca, es_a, veces=5000, semilla=0) -> float:
    """¿Saldría esta diferencia si la etiqueta del grupo no dijera nada?"""
    rng = np.random.default_rng(semilla)
    marca, es_a = np.asarray(marca, float), np.asarray(es_a, bool)

    def resta(quien):
        return marca[quien].mean() - marca[~quien].mean()

    vista = abs(resta(es_a))
    mas = sum(
        abs(resta(rng.permutation(es_a))) >= vista for _ in range(veces)
    )
    return (mas + 1) / (veces + 1)
