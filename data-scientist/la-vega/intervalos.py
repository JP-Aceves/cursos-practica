"""De una muestra al total: error estándar y remuestreo."""
import numpy as np
import pandas as pd

azar = np.random.default_rng(3)


def intervalo_tasa(x):
    """Intervalo del 95 % de una proporción, con la fórmula."""
    p = np.mean(x)
    ee = np.sqrt(p * (1 - p) / len(x))
    return p - 1.96 * ee, p + 1.96 * ee


def remuestreo(x, resumen, veces=5000):
    """Intervalo del 95 % de cualquier resumen, volviendo a sortear la muestra."""
    x = np.asarray(x)
    valores = [resumen(azar.choice(x, len(x))) for _ in range(veces)]
    return np.percentile(valores, [2.5, 97.5])


def cobertura(total, n=200, veces=2000):
    """¿Cuántas veces el intervalo contiene la tasa de verdad?"""
    verdad, dentro = total.mean(), 0
    for _ in range(veces):
        a, b = intervalo_tasa(azar.choice(total, n, replace=False))
        dentro += a <= verdad <= b
    return dentro / veces


if __name__ == "__main__":
    d = pd.read_parquet("datos/clientes.parquet")
    e = pd.read_parquet("datos/entregas.parquet")
    total = d["baja"].to_numpy()
    for n in (50, 200, 800):
        a, b = intervalo_tasa(azar.choice(total, n, replace=False))
        print(f"muestra de {n}: entre {100 * a:.1f} y {100 * b:.1f} %")
    print("cobertura con 200:", cobertura(total))
    m = azar.choice(e["retraso"].dropna(), 300, replace=False)
    print("mediana:", np.median(m), remuestreo(m, np.median))
    print("percentil 90:", np.percentile(m, 90), remuestreo(m, lambda x: np.percentile(x, 90)))
    g = d[d["canal"] == "sin dato"]["baja"]
    print("sin dato:", g.mean().round(3), np.round(intervalo_tasa(g), 3))
    quejas = d[d["incidencias"] > 0]["baja"]
    print("solo quien se quejó:", quejas.mean().round(3), "· todos:", total.mean().round(3))
