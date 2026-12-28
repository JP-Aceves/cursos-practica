"""Una regresión logística en una tubería, y las notas que importan."""
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, confusion_matrix, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from tabla import GRUPOS, NUMEROS, separar, tabla


def preparar():
    numeros = make_pipeline(SimpleImputer(strategy="median"), StandardScaler())
    return make_column_transformer((numeros, NUMEROS),
                                   (OneHotEncoder(handle_unknown="ignore"), GRUPOS))


def modelo(**opciones):
    return make_pipeline(preparar(), LogisticRegression(**opciones))


def notas(y, p, llamadas=200):
    """AUC, precisión media y, de los primeros de la lista, cuántos se van."""
    primeros = pd.Series(p, index=y.index).nlargest(llamadas).index
    return {"auc": roc_auc_score(y, p), "ap": average_precision_score(y, p),
            "precision_200": y[primeros].mean(), "encuentra_200": y[primeros].sum() / y.sum()}


if __name__ == "__main__":
    antes, despues = separar(tabla())
    X = NUMEROS + GRUPOS
    m = modelo().fit(antes[X], antes["baja"])
    p = m.predict_proba(despues[X])[:, 1]
    print(pd.Series(notas(despues["baja"], p)).round(3).to_string())
    print("con umbral 0,5:\n", confusion_matrix(despues["baja"], p >= .5))
    print("con umbral 0,25:\n", confusion_matrix(despues["baja"], p >= .25))
    pesos = pd.Series(m[-1].coef_[0], m[0].get_feature_names_out())
    print(pesos.round(2).sort_values().to_string())
