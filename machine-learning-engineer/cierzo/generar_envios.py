"""Envíos de Cierzo de enero a noviembre de 2026. Empresa inventada: la probabilidad de llegar tarde está escrita aquí."""
from pathlib import Path

import numpy as np
import pandas as pd

DATOS = Path("datos")
CENTROS = {"Zaragoza": 0.0, "Madrid": 0.35, "Barcelona": 0.25, "Sevilla": 0.1, "Bilbao": 0.15}
N = 60_000


def verdad(t):
    """La probabilidad real de que cada envío llegue tarde. En un trabajo de verdad, esto no lo sabe nadie."""
    puntos = (-3.5 + t.centro.map(CENTROS) + 0.0035 * t.km + 0.10 * (t.kilos > 15) + 2.0 * (t.hora > 18)
              + 0.07 * t.lluvia_mm + 9 * np.maximum(t.carga - 0.75, 0)      # por debajo del 75 % no pasa nada
              + 1.2 * ((t.lluvia_mm > 4) & (t.km > 250)))                   # lluvia y carretera larga se suman
    return 1 / (1 + np.exp(-puntos))


def generar(n=N, semilla=7, desde="2026-01-01", dias=334):
    azar = np.random.default_rng(semilla)
    fecha = pd.Timestamp(desde) + pd.to_timedelta(np.sort(azar.integers(0, dias, n)), unit="D")
    centro = azar.choice(list(CENTROS), n, p=[0.3, 0.25, 0.2, 0.15, 0.1])
    km = np.round(azar.gamma(2.2, 95, n) + 4, 1)
    kilos = np.round(azar.lognormal(0.8, 0.9, n), 2)
    hora = np.clip(azar.normal(14, 3.2, n), 7, 21).round(1)
    lluvia = np.where(azar.random(n) < 0.18, azar.exponential(6, n), 0).round(1)
    # la carga del centro sube en noviembre y los lunes
    carga = 0.62 + 0.10 * (fecha.day_of_week == 0) + 0.16 * (fecha.month == 11) + azar.normal(0, 0.09, n)
    carga = np.clip(carga, 0.2, 1.2).round(3)
    t = pd.DataFrame({"envio": np.arange(1, n + 1), "fecha": fecha, "centro": centro, "km": km, "kilos": kilos,
                      "hora": hora, "lluvia_mm": lluvia, "carga": np.asarray(carga)})
    return t.assign(tarde=(azar.random(n) < verdad(t)).astype(int))


def main():
    DATOS.mkdir(exist_ok=True)
    t = generar()
    t.to_csv(DATOS / "envios.csv", index=False)
    print(len(t), "envíos,", f"{t.tarde.mean():.1%} tarde")
    print(t.groupby(t.fecha.dt.month).tarde.mean().round(3).to_dict())


if __name__ == "__main__":
    main()
