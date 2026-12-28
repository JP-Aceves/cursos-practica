"""¿Decide la persona o firma? Se mira en el registro de revisiones."""

import numpy as np
import pandas as pd

from puente.tasas import escrita


def simular(tecnico, mira: float, n=400, trampas=20, semilla=0):
    """`mira` es la parte de los casos que lee de verdad."""
    rng = np.random.default_rng(semilla)
    propuesta = rng.random(n) < 0.3
    correcta = np.where(rng.random(n) < 0.15, ~propuesta, propuesta)
    trampa = np.zeros(n, bool)
    trampa[rng.choice(n, trampas, replace=False)] = True
    # En la trampa, la propuesta que se enseña es un disparate a propósito
    propuesta = np.where(trampa, ~correcta, propuesta)
    lee = rng.random(n) < mira
    final = np.where(lee, correcta, propuesta)
    segundos = np.where(lee, rng.gamma(6, 14, n), rng.gamma(3, 2, n))
    return pd.DataFrame(
        {
            "tecnico": tecnico,
            "propuesta": propuesta,
            "final": final,
            "trampa": trampa,
            "segundos": segundos.round(),
        }
    )


def repaso(tabla) -> pd.DataFrame:
    filas = []
    for quien, t in tabla.groupby("tecnico"):
        cambia = t["final"] != t["propuesta"]
        ve = cambia[t["trampa"]]
        filas.append(
            {
                "técnico": quien,
                "cambia la propuesta": escrita(cambia.sum(), len(t)),
                "trampas vistas": f"{ve.sum()} de {len(ve)}",
                "segundos (mediana)": t["segundos"].median(),
            }
        )
    return pd.DataFrame(filas)


if __name__ == "__main__":
    todo = pd.concat(
        [simular("A", 0.95, semilla=1), simular("B", 0.10, semilla=2)]
    )
    print(repaso(todo).to_string(index=False))
