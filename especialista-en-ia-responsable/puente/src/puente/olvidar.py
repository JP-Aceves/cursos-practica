"""Borrar a una persona: de la tabla siempre, del modelo si hace falta."""

import time

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier

from puente.criba import entrenar, puntuar
from puente.datos import RASGOS, cargar

PLAZO = pd.DateOffset(months=12)


def caducar(tabla, hoy) -> pd.DataFrame:
    """La política de Puente: doce meses y fuera."""
    return tabla[tabla["fecha"] >= pd.Timestamp(hoy) - PLAZO]


class PorTrozos:
    """Reparte a la gente en k grupos con un modelo cada uno.

    Al borrar a alguien solo se repite el suyo (idea de SISA, 2019).
    """

    def __init__(self, k=5):
        self.k = k

    def aprender(self, tabla):
        self.tabla = tabla.assign(trozo=tabla["persona"] % self.k)
        self.modelos = [self._uno(t) for t in range(self.k)]
        return self

    def _uno(self, trozo):
        suyo = self.tabla[self.tabla["trozo"] == trozo]
        bosque = RandomForestClassifier(
            200, min_samples_leaf=50, n_jobs=-1, random_state=0
        )
        return bosque.fit(suyo[RASGOS].astype(float), suyo["llamada"])

    def olvidar(self, persona):
        self.tabla = self.tabla[self.tabla["persona"] != persona]
        trozo = persona % self.k
        self.modelos[trozo] = self._uno(trozo)

    def puntuar(self, tabla):
        X = tabla[RASGOS].astype(float)
        return np.mean(
            [m.predict_proba(X)[:, 1] for m in self.modelos], axis=0
        )


if __name__ == "__main__":
    df = cargar()
    quedan = caducar(df, "2026-08-31")
    print(f"con el plazo de 12 meses quedan {len(quedan)} de {len(df)}")
    persona = int(quedan["persona"].mode()[0])
    antes = puntuar(entrenar(quedan, "1"), quedan)
    sin = quedan[quedan["persona"] != persona]
    despues = puntuar(entrenar(sin, "1"), quedan)
    salto = abs(antes - despues).max()
    print(f"sin esa persona, la nota que más cambia: {salto:.4f}")

    t = time.perf_counter()
    trozos = PorTrozos().aprender(quedan)
    todo = time.perf_counter() - t
    t = time.perf_counter()
    trozos.olvidar(persona)
    una = time.perf_counter() - t
    print(f"entrenar todo {todo:.2f} s, olvidar a una {una:.2f} s")
