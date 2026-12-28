"""Agrupar clientes por cómo compran, sin una respuesta que copiar."""
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.preprocessing import StandardScaler

COLUMNAS = ["pedidos", "importe", "extras", "sin_comprar"]


def compras(semilla=31):
    """Clientes de la tienda suelta de La Vega. El tipo es la verdad y no se usa para agrupar."""
    azar = np.random.default_rng(semilla)
    tipos = {"semanal": (900, 44, 6, 24, 5, .15), "despensa": (400, 11, 3, 68, 14, .45),
             "de paso": (700, 3, 1.5, 26, 8, .20)}
    trozos = []
    for tipo, (n, ped, dped, imp, dimp, ext) in tipos.items():
        trozos.append(pd.DataFrame({
            "tipo": tipo, "pedidos": azar.normal(ped, dped, n).round().clip(1, 52),
            "importe": azar.normal(imp, dimp, n).clip(8).round(2),
            "extras": azar.beta(ext * 12, (1 - ext) * 12, n).round(3),
            "sin_comprar": azar.exponential({"semanal": 6, "despensa": 25, "de paso": 120}[tipo], n).round()}))
    return pd.concat(trozos, ignore_index=True)


def agrupar(d, k, semilla=0, escalar=True):
    X = StandardScaler().fit_transform(d[COLUMNAS]) if escalar else d[COLUMNAS].to_numpy()
    m = KMeans(k, n_init=10, random_state=semilla).fit(X)
    return m.labels_, m.inertia_, silhouette_score(X, m.labels_)


def estabilidad(d, k, veces=10):
    """Agrupa dos mitades al azar y mira si a los comunes les toca el mismo grupo."""
    azar, notas = np.random.default_rng(0), []
    for i in range(veces):
        a, b = (d.iloc[azar.choice(len(d), len(d) * 8 // 10, replace=False)] for _ in "ab")
        ga, gb = (pd.Series(agrupar(t, k, i)[0], t.index) for t in (a, b))
        comunes = ga.index.intersection(gb.index)
        notas.append(adjusted_rand_score(ga[comunes], gb[comunes]))
    return np.mean(notas)


if __name__ == "__main__":
    d = compras()
    for k in range(2, 8):
        _, inercia, silueta = agrupar(d, k)
        print(k, "grupos · inercia %5.0f · silueta %.2f · estabilidad %.2f"
              % (inercia, silueta, estabilidad(d, k)))
    d["grupo"] = agrupar(d, 3)[0]
    ficha = d.groupby("grupo")[COLUMNAS].median()
    ficha["clientes"] = d["grupo"].value_counts()
    ficha["gasto_total"] = (d["pedidos"] * d["importe"]).groupby(d["grupo"]).sum().round()
    print(ficha.round(2).to_string())
    print(pd.crosstab(d["tipo"], d["grupo"]).to_string())
    for escalar in (True, False):
        parecido = adjusted_rand_score(d["tipo"], agrupar(d, 3, escalar=escalar)[0])
        print("escalado" if escalar else "sin escalar", round(parecido, 2))
    azar = np.random.default_rng(0)
    nube = pd.DataFrame(azar.normal(size=(2000, 4)), columns=COLUMNAS)
    print("una nube sin grupos, k=3: silueta %.2f · estabilidad %.2f"
          % (agrupar(nube, 3)[2], estabilidad(nube, 3)))
