"""Lo que dijo el modelo que trabaja contra lo que pasó, semana a semana."""

import os
import sys

import mlflow
import numpy as np
import pandas as pd
from prometheus_client import CollectorRegistry, Gauge, push_to_gateway

from compas import config, modelo
from compas.datos import RASGOS, etiquetar, leer
from compas.registro import NOMBRE


def por_semana(t: pd.DataFrame, nota: np.ndarray) -> pd.DataFrame:
    filas = []
    for semana, i in t.reset_index(drop=True).groupby("semana").indices.items():
        x, n = t.iloc[i], nota[i]
        filas.append(
            {
                "semana": f"{semana:%Y-%m-%d}",
                "decia": n.mean(),
                "fue": x.baja.mean(),
                "acierto": modelo.acierto(x, n),
            }
        )
    return pd.DataFrame(filas).set_index("semana")


def main() -> None:
    p = config.leer()["datos"]
    plazo = int(sys.argv[1]) if len(sys.argv) > 1 else p["plazo_dias"]
    t = etiquetar(*leer(config.crudo(), p["hoy"]), p["hoy"], plazo)
    t = t[t.semana >= t.semana.max() - pd.Timedelta(weeks=7)]
    m = mlflow.pyfunc.load_model(f"models:/{NOMBRE}@produccion")
    tabla = por_semana(t, np.asarray(m.predict(t[RASGOS]))[:, 1])
    print(tabla.round(3).to_string())
    if puerta := os.environ.get("COMPAS_PUSH"):
        r = CollectorRegistry()
        for c, v in tabla.iloc[-1].items():
            Gauge(f"compas_real_{c}", f"Última semana cerrada: {c}", registry=r).set(v)
        push_to_gateway(puerta, job=f"acierto-{plazo}", registry=r)


if __name__ == "__main__":
    main()
