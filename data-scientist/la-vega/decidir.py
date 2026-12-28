"""De una probabilidad a una lista de llamadas, y por qué está cada uno en ella."""
import numpy as np
import pandas as pd
from sklearn.inspection import permutation_importance
from sklearn.metrics import brier_score_loss, roc_auc_score

from logistica import modelo
from tabla import GRUPOS, NUMEROS, separar, tabla

X = NUMEROS + GRUPOS
COSTE, VALOR, EXITO = 4, 60, .25  # euros por llamada, euros por cliente que se queda, y a cuántos convence


def calibracion(y, p, trozos=5):
    """¿De los que dice «30 %», se van tres de cada diez?"""
    t = pd.DataFrame({"y": y, "p": p}).groupby(pd.qcut(p, trozos, labels=False))
    return t.agg(dice=("p", "mean"), pasa=("y", "mean"), clientes=("y", "size"))


def beneficio(y, p, umbral):
    """Lo que se gana llamando a quien pasa del umbral."""
    llamados = p >= umbral
    return (y[llamados].sum() * EXITO * VALOR - llamados.sum() * COSTE), llamados.sum()


def explicar(m, cliente):
    """Cuánto empuja cada columna a este cliente frente al cliente medio."""
    z = pd.Series(m[0].transform(cliente)[0], m[0].get_feature_names_out())
    pesos = pd.Series(m[-1].coef_[0], z.index)
    return (z * pesos).rename(lambda c: c.split("__")[1]).sort_values(key=abs, ascending=False)


if __name__ == "__main__":
    antes, despues = separar(tabla())
    y = despues["baja"]
    m = modelo().fit(antes[X], antes["baja"])
    p = m.predict_proba(despues[X])[:, 1]
    print(calibracion(y, p).round(3).to_string())
    q = modelo(class_weight="balanced").fit(antes[X], antes["baja"]).predict_proba(despues[X])[:, 1]
    for nombre, r in (("normal", p), ("con pesos", q)):
        print(nombre, "auc %.3f brier %.3f media %.3f" % (roc_auc_score(y, r), brier_score_loss(y, r), r.mean()))
    print("umbral que compensa:", round(COSTE / (EXITO * VALOR), 3))
    for u in (0, .15, .20, COSTE / (EXITO * VALOR), .35, .5):
        print("umbral %.2f: %5.0f € con %d llamadas" % (u, *beneficio(y, p, u)))
    regla = despues["incidencias"] > 0
    print("la regla de hoy: %.0f € con %d llamadas" % beneficio(y, regla.astype(float).to_numpy(), .5))
    print("los 200 primeros: %.0f € con %d llamadas" % beneficio(y, p, np.sort(p)[-200]))
    i = permutation_importance(m, despues[X], y, scoring="roc_auc", n_repeats=30, random_state=0)
    print(pd.Series(i.importances_mean, X).sort_values(ascending=False).round(3).to_string())
    uno = despues.loc[[despues.index[np.argmax(p)]], X]
    print(uno.to_string(), "\n", p.max().round(3), "\n", explicar(m, uno).round(2).head(5).to_string())
