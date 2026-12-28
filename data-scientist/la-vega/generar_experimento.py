"""Datos inventados de La Vega: prueba A/B de la primera caja a mitad de precio."""
import numpy as np
import pandas as pd


def experimento(n=24000, roto=False, efecto=.012, semilla=7):
    azar = np.random.default_rng(semilla)
    d = pd.DataFrame({"visitante_id": np.arange(1, n + 1)})
    d["dia"] = azar.integers(1, 15, n)
    d["movil"] = azar.random(n) < .6
    d["grupo"] = azar.choice(["A", "B"], n)
    p = np.where(d["movil"], .085, .125) + efecto * (d["grupo"] == "B")
    d["alta"] = (azar.random(n) < p).astype(int)
    gasto = azar.lognormal(3.0, .6, n) * np.where(d["grupo"] == "B", .93, 1)
    d["ingreso"] = (gasto * d["alta"]).round(2)    # de las 4 primeras semanas
    if roto:  # la página B tarda en móvil y parte de sus visitas no se registra
        perdidas = d["movil"] & (d["grupo"] == "B") & (azar.random(n) < .12)
        d = d[~perdidas]
    return d


if __name__ == "__main__":
    experimento().to_csv("datos/experimento.csv", index=False)
    experimento(roto=True, semilla=8).to_csv("datos/experimento_roto.csv", index=False)
