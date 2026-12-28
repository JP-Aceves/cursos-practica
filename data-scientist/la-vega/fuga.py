"""Tres maneras de sacar un sobresaliente que no vale."""
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline

from tabla import NUMEROS, separar, tabla


def nota(columnas, antes, despues):
    m = RandomForestClassifier(300, min_samples_leaf=20, random_state=0, n_jobs=-1)
    m.fit(antes[columnas].fillna(0), antes["baja"])
    return roc_auc_score(despues["baja"], m.predict_proba(despues[columnas].fillna(0))[:, 1])


def columnas_de_ruido(filas=200, columnas=2000):
    """Nada predice nada. ¿Qué nota sale si eliges columnas mirando todas las filas?"""
    azar = np.random.default_rng(0)
    X, y = azar.normal(size=(filas, columnas)), azar.integers(0, 2, filas)
    elegidas = SelectKBest(f_classif, k=20).fit_transform(X, y)
    mal = cross_val_score(LogisticRegression(), elegidas, y, cv=5, scoring="roc_auc").mean()
    bien = cross_val_score(make_pipeline(SelectKBest(f_classif, k=20), LogisticRegression()),
                           X, y, cv=5, scoring="roc_auc").mean()
    return mal, bien


if __name__ == "__main__":
    antes, despues = separar(tabla())
    print("lo que se sabe el día 28:", round(nota(NUMEROS, antes, despues), 3))
    print("con las entregas totales:", round(nota(NUMEROS + ["entregas"], antes, despues), 3))
    print("con el cupón de retención:", round(nota(NUMEROS + ["cupon_retencion"], antes, despues), 3))
    print("ruido, eligiendo antes y dentro: %.2f y %.2f" % columnas_de_ruido())
