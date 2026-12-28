"""Evaluar Criba: el corte según el coste, por puestos, y si es de fiar."""

import joblib
import numpy as np

from puente.criba import puntuar
from puente.datos import cargar, con_prueba, partir
from puente.generar import DATOS
from puente.tasas import escrita

LLAMADA = 6  # euros: diez minutos de una técnica
APTA_PERDIDA = 15  # euros: lo que cuesta buscar a otra persona


def coste(y, elegida) -> float:
    return LLAMADA * elegida.sum() + APTA_PERDIDA * (y & ~elegida).sum()


def mejor_corte(y, p) -> float:
    cortes = np.arange(0.05, 0.96, 0.01)
    return float(min(cortes, key=lambda c: coste(y, p >= c)))


def tramos(y, p, n=10):
    """Lo que dice y lo que pasa, en diez trozos iguales."""
    orden = np.array_split(np.argsort(p), n)
    return [(float(p[i].mean()), float(y[i].mean())) for i in orden]


def descuadre(y, p) -> float:
    return float(np.mean([abs(a - b) for a, b in tramos(y, p)]))


if __name__ == "__main__":
    aprender, probar = partir(cargar())
    elegir, _ = partir(con_prueba(aprender), semilla=2)
    probar = con_prueba(probar)
    for v in "12":
        m = joblib.load(DATOS / f"criba-{v}.joblib")
        y, p = probar["prueba"].to_numpy(bool), puntuar(m, probar)
        c = mejor_corte(elegir["prueba"].to_numpy(bool), puntuar(m, elegir))
        print(f"versión {v}: corte {c:.2f}, llama a {(p >= c).mean():.0%}, "
              f"coste {coste(y, p >= c) / len(y):.2f} € por solicitud")  # fmt: skip
        print(f"  llamar a todos {coste(y, y | True) / len(y):.2f} €, "
              f"a nadie {coste(y, y & False) / len(y):.2f} €")  # fmt: skip
        print(f"  descuadre {descuadre(y, p):.3f}")
        for dice, pasa in tramos(y, p)[::3]:
            print(f"    dice {dice:.0%}, pasa {pasa:.0%}")
    alto = p >= np.quantile(p, 0.7)
    for puesto, t in probar.assign(alto=alto).groupby("puesto"):
        apta = t["prueba"] == 1
        print(
            f"  {puesto:9} encuentra {escrita(t['alto'][apta].sum(), apta.sum())}"
        )
