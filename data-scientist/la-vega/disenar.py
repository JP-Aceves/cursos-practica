"""Diseño de la prueba: primera caja a mitad de precio."""
import hashlib

import numpy as np
from scipy.stats import ttest_ind
from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize

VISITAS_DIA = 1_700


def grupo(visitante_id, prueba="mitad-primera-caja"):
    """El mismo visitante cae siempre en el mismo grupo."""
    huella = hashlib.sha256(f"{prueba}:{visitante_id}".encode()).hexdigest()
    return "B" if int(huella[:8], 16) % 100 < 50 else "A"


def plan(base, minimo, potencia=.80):
    n = NormalIndPower().solve_power(proportion_effectsize(base + minimo, base), power=potencia, alpha=.05)
    dias = 2 * n / VISITAS_DIA
    return int(np.ceil(n)), int(np.ceil(dias / 7) * 7)      # semanas enteras


def prueba_a_a(veces=2000, n=5000, semilla=1):
    """Dos grupos iguales: ¿cada cuánto sale «significativo»?"""
    azar = np.random.default_rng(semilla)
    a = azar.random((veces, n)) < .10
    b = azar.random((veces, n)) < .10
    return (ttest_ind(a, b, axis=1).pvalue < .05).mean()


if __name__ == "__main__":
    grupos = [grupo(i) for i in range(1, 24_001)]
    print("en B:", round(np.mean([g == "B" for g in grupos]), 3), "· el 7 siempre en", grupo(7), grupo(7))
    for minimo in (.02, .012, .006):
        print(f"ver +{100 * minimo:.1f} puntos: {plan(.10, minimo)[0]} por grupo, {plan(.10, minimo)[1]} días")
    print("falsas alarmas en A/A:", prueba_a_a())
