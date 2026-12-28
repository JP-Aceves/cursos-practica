"""El azar por simulación: contar en vez de recordar fórmulas."""
import numpy as np

azar = np.random.default_rng(1)
VECES = 100_000


def bajas_en_una_semana(clientes=200, p=.20):
    """Cuántas bajas salen si 200 clientes tienen un 20 % de irse."""
    return azar.binomial(clientes, p, VECES)


def ley_de_los_grandes(p=.20, hasta=5000):
    tiradas = azar.random(hasta) < p
    acumulada = tiradas.cumsum() / np.arange(1, hasta + 1)
    return {n: round(100 * float(acumulada[n - 1]), 1) for n in (10, 100, 1000, 5000)}


def alarma(base=.20, acierta=.80, falsa=.30, clientes=1_000_000):
    """De los clientes con alarma, ¿cuántos se van de verdad?"""
    se_va = azar.random(clientes) < base
    suena = np.where(se_va, azar.random(clientes) < acierta, azar.random(clientes) < falsa)
    return se_va[suena].mean(), base * acierta / (base * acierta + (1 - base) * falsa)


if __name__ == "__main__":
    b = bajas_en_una_semana()
    print("media", b.mean().round(1), "· desviación", b.std().round(1))
    print("95 % entre", np.percentile(b, [2.5, 97.5]), "· 50 o más:", (b >= 50).mean().round(3))
    print("tasa según el tamaño:", ley_de_los_grandes())
    medias = azar.gamma(2, 9, (20_000, 50)).mean(axis=1)   # retrasos, de 50 en 50
    print("medias de 50 retrasos:", medias.mean().round(1), "±", medias.std().round(2))
    print("alarma: simulado %.3f, con la fórmula %.3f" % alarma())
