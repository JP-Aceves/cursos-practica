"""Datos inventados de La Vega: cajas por día y bajas por ciudad y semana."""
import numpy as np
import pandas as pd


def demanda(semilla=11):
    azar = np.random.default_rng(semilla)
    dias = pd.date_range("2024-01-01", "2026-06-28", freq="D")
    t = np.arange(len(dias))
    semana = np.array([1.15, 1.05, 1.0, 1.05, 1.25, .75, .45])[dias.day_of_week]
    anual = 1 + .12 * np.cos(2 * np.pi * (dias.day_of_year - 20) / 365.25)
    agosto = np.where(dias.month == 8, .70, 1.0)
    nivel = 220 + .16 * t
    cajas = nivel * semana * anual * agosto * azar.lognormal(0, .06, len(t))
    return pd.DataFrame({"fecha": dias, "cajas": cajas.round().astype(int)})


def bajas_por_ciudad(semilla=12):
    """En la semana 21 Valencia estrena reparto de tarde: baja 0,8 puntos."""
    azar = np.random.default_rng(semilla)
    filas = []
    for ciudad, base, activos in [("Madrid", 2.6, 9000), ("Valencia", 3.4, 6000)]:
        for s in range(1, 41):
            tasa = base - .015 * s - (.8 if ciudad == "Valencia" and s >= 21 else 0)
            filas.append((ciudad, s, activos, azar.binomial(activos, tasa / 100)))
    return pd.DataFrame(filas, columns=["ciudad", "semana", "activos", "bajas"])


if __name__ == "__main__":
    demanda().to_csv("datos/demanda.csv", index=False)
    bajas_por_ciudad().to_csv("datos/bajas_ciudad.csv", index=False)
