"""Cuántos datos hacen falta y qué pasa al mirar muchas cosas."""
import numpy as np
from statsmodels.stats.multitest import multipletests
from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize, proportions_ztest

azar = np.random.default_rng(5)


def potencia_simulada(p_a, p_b, n, veces=4000):
    a, b = azar.binomial(n, p_a, veces), azar.binomial(n, p_b, veces)
    p = [proportions_ztest([y, x], [n, n])[1] for x, y in zip(a, b)]
    return np.mean(np.array(p) < .05)


def exageracion(p_a, p_b, n, veces=4000):
    """Diferencia media entre las pruebas que salen significativas, en puntos."""
    a, b = azar.binomial(n, p_a, veces), azar.binomial(n, p_b, veces)
    p = np.array([proportions_ztest([y, x], [n, n])[1] for x, y in zip(a, b)])
    return 100 * ((b - a) / n)[p < .05].mean()


def tamano(p_a, p_b, potencia=.80):
    efecto = proportion_effectsize(p_b, p_a)
    return int(np.ceil(NormalIndPower().solve_power(efecto, power=potencia, alpha=.05)))


if __name__ == "__main__":
    for n in (200, 500, 1000, 2000):
        print(f"{n} por grupo: potencia {potencia_simulada(.20, .16, n):.2f} · "
              f"si sale, dice {exageracion(.20, .16, n):.1f} puntos")
    print("para ver de 20 a 16 %:", tamano(.20, .16), "por grupo · de 20 a 18 %:", tamano(.20, .18))
    # Veinte preguntas sin nada detrás, muchas veces
    p = azar.random((10_000, 20))
    print("al menos un falso positivo en 20:", (p.min(axis=1) < .05).mean().round(2))
    print("con Bonferroni:", (p.min(axis=1) < .05 / 20).mean().round(2))
    reales = np.array([.0004, .003, .012, .021, .034, .20, .41, .55, .73, .90])
    for metodo in ("bonferroni", "fdr_bh"):
        print(metodo, multipletests(reales, .05, metodo)[0].sum(), "de 10")
