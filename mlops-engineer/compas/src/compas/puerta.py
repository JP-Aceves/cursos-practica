"""El aspirante contra el que trabaja: mismo examen, mismas personas sorteadas."""

import json
import sys

import mlflow
import numpy as np
import pandas as pd
from mlflow import MlflowClient
from mlflow.exceptions import MlflowException

from compas import config, modelo
from compas.datos import RASGOS
from compas.puerta_minima import MINIMOS
from compas.registro import NOMBRE

NO_PASA = 99  # distinto de 1, que es lo que devuelve un programa roto
MARGEN = 0.02  # lo que aceptamos perder en acierto, como mucho


def notas(version: str, t: pd.DataFrame) -> np.ndarray:
    m = mlflow.pyfunc.load_model(f"models:/{NOMBRE}/{version}")
    return np.asarray(m.predict(t[RASGOS]))[:, 1]


def diferencia(t: pd.DataFrame, nueva, vieja, veces: int = 200) -> tuple[float, float]:
    """Entre qué valores se mueve (nueva - vieja) si las personas fueran otras."""
    t = t.reset_index(drop=True)
    filas = t.groupby("socio").indices
    socios = np.array(list(filas))
    rng, difs = np.random.default_rng(0), []
    for _ in range(veces):
        i = np.concatenate([filas[s] for s in rng.choice(socios, len(socios))])
        x = t.iloc[i]
        difs.append(modelo.acierto(x, nueva[i]) - modelo.acierto(x, vieja[i]))
    bajo, alto = np.percentile(difs, [5, 95])
    return float(bajo), float(alto)


def en_produccion(c: MlflowClient) -> str | None:
    try:
        return c.get_model_version_by_alias(NOMBRE, "produccion").version
    except MlflowException:
        return None


def main() -> None:
    aspirante = sys.argv[1]
    c = MlflowClient()
    t = pd.read_parquet(config.listo() / "prueba.parquet")
    nueva = notas(aspirante, t)
    acierto = modelo.acierto(t, nueva)
    informe = {"aspirante": aspirante, "acierto": round(acierto, 3)}
    pasa = acierto >= MINIMOS["acierto_200"]
    if (actual := en_produccion(c)) and actual != aspirante:
        vieja = notas(actual, t)
        bajo, alto = diferencia(t, nueva, vieja)
        informe |= {
            "actual": actual,
            "acierto_actual": round(modelo.acierto(t, vieja), 3),
        }
        informe |= {"diferencia": [round(bajo, 3), round(alto, 3)]}
        pasa = pasa and bajo > -MARGEN
    informe["pasa"] = bool(pasa)
    c.set_model_version_tag(NOMBRE, aspirante, "puerta", "pasa" if pasa else "no pasa")
    print(json.dumps(informe))
    sys.exit(0 if pasa else NO_PASA)


if __name__ == "__main__":
    main()
