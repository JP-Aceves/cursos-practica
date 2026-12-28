"""Criba: ordena las solicitudes. La 1 aprende de las llamadas de antes;
la 2, de la prueba que se hizo a todo el mundo, y no mira el hueco."""

import joblib
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from puente.datos import RASGOS, SIN_HUECO, cargar, con_prueba, partir
from puente.generar import DATOS

VERSIONES = {"1": ("llamada", RASGOS), "2": ("prueba", SIN_HUECO)}
PLAZAS = 0.30  # el equipo puede llamar a 3 de cada 10


def entrenar(tabla, version: str):
    objetivo, rasgos = VERSIONES[version]
    if objetivo == "prueba":
        tabla = con_prueba(tabla)
    modelo = make_pipeline(StandardScaler(), LogisticRegression())
    return modelo.fit(
        tabla[rasgos].astype(float), tabla[objetivo].astype(int)
    )


def puntuar(modelo, tabla) -> np.ndarray:
    rasgos = list(modelo.feature_names_in_)
    return modelo.predict_proba(tabla[rasgos].astype(float))[:, 1]


def corte(puntos, plazas=PLAZAS) -> float:
    return float(np.quantile(puntos, 1 - plazas))


if __name__ == "__main__":
    aprender, probar = partir(cargar())
    for v in VERSIONES:
        modelo = entrenar(aprender, v)
        joblib.dump(modelo, DATOS / f"criba-{v}.joblib")
        pesos = dict(
            zip(VERSIONES[v][1], modelo[-1].coef_[0].round(2), strict=True)
        )
        print("versión", v, {k: float(p) for k, p in pesos.items()})
