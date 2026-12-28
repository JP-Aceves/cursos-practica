"""La llamada, por fin, a sorteo: cuánta gente hace falta y qué saldría."""
import numpy as np
import pandas as pd
from statsmodels.stats.proportion import confint_proportions_2indep

from disenar import grupo
from potencia import tamano


def simular(meses=6, base=.45, efecto=-.10, semilla=5):
    """Cada mes, la mitad de los de más riesgo recibe la llamada y la otra mitad no."""
    azar = np.random.default_rng(semilla)
    n = 200 * meses
    d = pd.DataFrame({"cliente_id": np.arange(n), "mes": np.repeat(np.arange(1, meses + 1), 200)})
    d["llamada"] = [int(grupo(i, "llamada-enero") == "B") for i in d["cliente_id"]]
    d["baja"] = (azar.random(n) < base + efecto * d["llamada"]).astype(int)
    return d


def resultado(d):
    a, b = (d.loc[d["llamada"] == g, "baja"] for g in (0, 1))
    bajo, alto = confint_proportions_2indep(b.sum(), len(b), a.sum(), len(a))
    return len(a), len(b), 100 * a.mean(), 100 * b.mean(), 100 * bajo, 100 * alto


if __name__ == "__main__":
    for efecto in (.15, .10, .05):
        n = tamano(.45, .45 - efecto)
        print("de 45 a %.0f %%: %d por grupo, %.1f meses de 200 clientes" % (45 - 100 * efecto, n, 2 * n / 200))
    d = simular()
    for meses in range(1, 7):
        print(meses, "meses: %d y %d clientes · sin %.1f %% · con %.1f %% · entre %.1f y %.1f"
              % resultado(d[d["mes"] <= meses]))
