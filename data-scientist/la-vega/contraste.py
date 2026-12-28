"""¿Casualidad o diferencia? El contraste por permutación."""
import numpy as np
import pandas as pd
from scipy import stats

azar = np.random.default_rng(4)


def permutacion(a, b, veces=10_000):
    """Diferencia observada y cuántas veces el azar da una igual o mayor."""
    a, b = np.asarray(a), np.asarray(b)
    observada = b.mean() - a.mean()
    juntos = np.concatenate([a, b])
    dif = np.empty(veces)
    for i in range(veces):
        azar.shuffle(juntos)                      # reparte las etiquetas al azar
        dif[i] = juntos[len(a):].mean() - juntos[:len(a)].mean()
    p = (np.sum(np.abs(dif) >= abs(observada)) + 1) / (veces + 1)
    return observada, p, dif


if __name__ == "__main__":
    d = pd.read_parquet("datos/clientes.parquet")
    amigo = d[d["canal"] == "amigo"]["baja"]
    buscador = d[d["canal"] == "buscador"]["baja"]
    grande = d[d["caja"] == "grande"]["baja"]
    pequena = d[d["caja"] == "pequeña"]["baja"]
    for nombre, a, b in [("amigo y buscador", amigo, buscador), ("grande y pequeña", grande, pequena)]:
        dif, p, _ = permutacion(a, b)
        t = stats.ttest_ind(b, a, equal_var=False)
        ic = 100 * np.array(t.confidence_interval())
        print(f"{nombre}: {100 * dif:.1f} puntos · p {p:.4f} · con t {t.pvalue:.2g} · "
              f"entre {ic[0]:.1f} y {ic[1]:.1f}")
