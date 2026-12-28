"""Validación cruzada: comparar, ajustar y no creerse al ganador."""
import numpy as np
import pandas as pd
from scipy.stats import loguniform, randint
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import (RandomizedSearchCV, RepeatedStratifiedKFold,
                                     StratifiedKFold, cross_val_score)
from sklearn.pipeline import make_pipeline

from arboles import X, candidatos
from logistica import modelo, notas, preparar
from tabla import separar, tabla

PLIEGUES = StratifiedKFold(5, shuffle=True, random_state=0)


def comparar(antes):
    """Los mismos 25 exámenes para todos."""
    muchos = RepeatedStratifiedKFold(n_splits=5, n_repeats=5, random_state=0)
    return pd.DataFrame({n: cross_val_score(m, antes[X], antes["baja"], cv=muchos, scoring="roc_auc")
                         for n, m in candidatos().items() if "árbol" not in n})


def buscar(antes, intentos=40):
    boosting = make_pipeline(preparar(), HistGradientBoostingClassifier(random_state=0))
    rangos = {"learning_rate": loguniform(.01, .3), "max_iter": randint(30, 300),
              "max_leaf_nodes": randint(3, 32), "min_samples_leaf": randint(10, 200)}
    b = RandomizedSearchCV(boosting, {f"histgradientboostingclassifier__{k}": v for k, v in rangos.items()},
                           n_iter=intentos, cv=PLIEGUES, scoring="roc_auc", random_state=0, n_jobs=4)
    return b.fit(antes[X], antes["baja"])


def suerte_del_ganador(intentos=40, filas=400):
    """Cuarenta modelos que no saben nada. ¿Qué nota tiene el mejor?"""
    azar = np.random.default_rng(1)
    y = azar.integers(0, 2, filas)
    return max(roc_auc_score(y, azar.random(filas)) for _ in range(intentos))


if __name__ == "__main__":
    antes, despues = separar(tabla())
    r = comparar(antes)
    print(r.agg(["mean", "std", "min", "max"]).round(3).to_string())
    print("logística gana a boosting en", (r["logística"] > r["boosting"]).sum(), "de", len(r))
    b = buscar(antes)
    print("mejor de la búsqueda:", round(b.best_score_, 3), "· el de serie:", round(r["boosting"].mean(), 3))
    print({k.split("__")[1]: round(float(v), 3) for k, v in b.best_params_.items()})
    print("el mejor de 40 que no saben nada:", round(suerte_del_ganador(), 3))
    print("EXAMEN, una sola vez")
    for nombre, m in (("logística", modelo().fit(antes[X], antes["baja"])), ("boosting ajustado", b)):
        print(nombre, {k: round(float(v), 3) for k, v in notas(despues["baja"], m.predict_proba(despues[X])[:, 1]).items()})
