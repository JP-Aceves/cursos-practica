"""Cuánto se parece la foto de hoy a la de referencia, y qué notas salen."""

import json
import os

import mlflow
import numpy as np
import pandas as pd
from prometheus_client import CollectorRegistry, Gauge, push_to_gateway

from compas import config
from compas.datos import RASGOS
from compas.registro import NOMBRE

REFERENCIA = ("2026-06-01", "2026-06-22")  # cuatro lunes que alguien ha mirado


def repartir(x: pd.Series, cortes: np.ndarray | None, valores: list) -> np.ndarray:
    if cortes is None:
        return x.value_counts(normalize=True).reindex(valores, fill_value=0).to_numpy()
    return np.histogram(x, cortes)[0] / len(x)


def psi(antes: pd.Series, ahora: pd.Series, trozos: int = 10) -> float:
    """0 es igual; por encima de 0,2 se suele mirar."""
    valores, cortes = sorted({*antes.unique(), *ahora.unique()}), None
    if antes.nunique() > 2 * trozos:
        cortes = np.unique(np.quantile(antes, np.linspace(0, 1, trozos + 1)))
        cortes[0], cortes[-1] = -np.inf, np.inf
    a = repartir(antes, cortes, valores) + 1e-4
    b = repartir(ahora, cortes, valores) + 1e-4
    return float(((b - a) * np.log(b / a)).sum())


def main() -> None:
    hoy = config.leer()["datos"]["hoy"]
    foto = pd.read_parquet(config.crudo() / f"socios-{hoy}.parquet")
    lunes = pd.date_range(*REFERENCIA, freq="W-MON")
    ref = pd.concat(
        pd.read_parquet(config.crudo() / f"socios-{d:%Y-%m-%d}.parquet") for d in lunes
    )
    m = mlflow.pyfunc.load_model(f"models:/{NOMBRE}@produccion")
    medias = [float(np.asarray(m.predict(t[RASGOS]))[:, 1].mean()) for t in (ref, foto)]
    cambios = {c: round(psi(ref[c], foto[c]), 3) for c in RASGOS}
    print(json.dumps({"nota_media": round(medias[1], 4), "psi": cambios}))

    if destino := os.environ.get("COMPAS_PUSH"):
        r = CollectorRegistry()
        Gauge("compas_nota_media_referencia", "En junio", registry=r).set(medias[0])
        Gauge("compas_nota_media", "En la última foto", registry=r).set(medias[1])
        g = Gauge("compas_psi", "Cambio de cada columna", ["columna"], registry=r)
        for c, v in cambios.items():
            g.labels(c).set(v)
        push_to_gateway(destino, job="lunes", registry=r)


if __name__ == "__main__":
    main()
