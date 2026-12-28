"""Entrenar y medir. Aquí no se lee ni se escribe ningún fichero."""

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score

from compas.datos import RASGOS

LLAMADAS = 200  # las que caben en una semana


def entrenar(t: pd.DataFrame, p: dict) -> HistGradientBoostingClassifier:
    p = dict(p)
    semilla = p.pop("semilla")
    m = HistGradientBoostingClassifier(random_state=semilla, **p)
    return m.fit(t[RASGOS], t.baja)


def acierto(t: pd.DataFrame, nota: np.ndarray, n: int = LLAMADAS) -> float:
    """De las n personas a las que llamarías cada semana, cuántas se iban de verdad."""
    por_semana = (
        t.assign(nota=nota).sort_values("nota", ascending=False).groupby("semana")
    )
    return float(por_semana.head(n).baja.mean())


def medir(m, t: pd.DataFrame) -> dict[str, float]:
    nota = m.predict_proba(t[RASGOS])[:, 1]
    return {
        "auc": float(roc_auc_score(t.baja, nota)),
        "acierto_200": acierto(t, nota),
        "tasa_baja": float(t.baja.mean()),
    }
