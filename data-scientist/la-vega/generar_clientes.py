"""Datos inventados de La Vega: clientes y entregas, con sus defectos."""
import numpy as np
import pandas as pd

azar = np.random.default_rng(2026)
N = 6000


def clientes():
    d = pd.DataFrame({"cliente_id": np.arange(1, N + 1)})
    d["alta"] = pd.Timestamp("2025-09-01") + pd.to_timedelta(azar.integers(0, 273, N), "D")
    d["ciudad"] = azar.choice(["Madrid", "Valencia", "Zaragoza"], N, p=[.5, .3, .2])
    d["canal"] = azar.choice(["buscador", "redes", "amigo"], N, p=[.45, .35, .20])
    d["caja"] = azar.choice(["pequeña", "grande"], N, p=[.6, .4])
    d["incidencias"] = azar.poisson(0.6, N)        # en las 4 primeras semanas
    d["pausas"] = azar.binomial(3, .15, N)
    # Se llama más a quien ha tenido problemas: por eso confunde.
    d["llamada"] = (azar.random(N) < np.where(d["incidencias"] > 0, .70, .10)).astype(int)
    z = (-2.1 + .75 * d["incidencias"] + .50 * d["pausas"] - .45 * d["llamada"]
         + .40 * (d["canal"] == "redes") - .50 * (d["canal"] == "amigo"))
    d["baja"] = (azar.random(N) < 1 / (1 + np.exp(-z))).astype(int)  # semanas 5 a 12
    d["cupon_retencion"] = ((d["baja"] == 1) & (azar.random(N) < .8)).astype(int)
    return d


def entregas(d):
    ultima = np.where(d["baja"] == 1, azar.integers(5, 13, len(d)), 12)
    e = d.loc[d.index.repeat(ultima), ["cliente_id", "alta", "ciudad", "caja"]].copy()
    e["semana"] = e.groupby("cliente_id").cumcount() + 1
    e["fecha"] = e["alta"] + pd.to_timedelta(7 * e["semana"], "D")
    base = np.where(e["caja"] == "grande", 27.0, 18.0)
    extras = np.where(azar.random(len(e)) < .3, azar.lognormal(1.6, .7, len(e)), 0)
    e["importe"] = (base + extras).round(2)
    zona = e["ciudad"].map({"Madrid": 1.35, "Valencia": 1.0, "Zaragoza": .9})
    e["retraso"] = (azar.gamma(2.0, 9.0, len(e)) * zona).round()
    return e.drop(columns=["alta", "caja"]).reset_index(drop=True)


def estropear(d, e):
    d, e = d.copy(), e.copy()
    d["alta"] = d["alta"].dt.strftime("%Y-%m-%d")
    raras = azar.choice(N, 300, replace=False)
    d.loc[raras, "alta"] = pd.to_datetime(d.loc[raras, "alta"]).dt.strftime("%d/%m/%Y")
    madrid = d.index[d["ciudad"] == "Madrid"]
    d.loc[azar.choice(madrid, 400, replace=False), "ciudad"] = " madrid"
    d.loc[azar.choice(N, 180, replace=False), "canal"] = None
    d = pd.concat([d, d.sample(120, random_state=1)], ignore_index=True)
    e["importe"] = e["importe"].astype(object)
    mal = azar.choice(len(e), 500, replace=False)
    e.loc[mal, "importe"] = e.loc[mal, "importe"].map(lambda v: f"{v:.2f} €".replace(".", ","))
    e.loc[azar.choice(len(e), 90, replace=False), "retraso"] = 999
    return d, e


if __name__ == "__main__":
    limpios = clientes()
    d, e = estropear(limpios, entregas(limpios))
    d.to_csv("datos/clientes_crudo.csv", index=False)
    e.to_csv("datos/entregas_crudo.csv", index=False)
    print(len(d), "filas de clientes ·", len(e), "filas de entregas")
