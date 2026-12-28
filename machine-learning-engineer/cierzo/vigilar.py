"""Noviembre: ¿han cambiado los datos?, ¿sigue acertando?, ¿sirve volver a entrenar?"""
import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score, roc_auc_score

from base import NUMEROS, arboles, envios
from publicar import COLUMNAS


def psi(antes, ahora, tramos=10):
    """Cuánto se ha movido una columna: 0 es igual; por encima de 0,2 se suele mirar."""
    cortes = np.unique(np.quantile(antes, np.linspace(0, 1, tramos + 1)[1:-1]))
    a, b = (np.bincount(np.digitize(x, cortes), minlength=len(cortes) + 1) / len(x) for x in (antes, ahora))
    a, b = np.clip(a, 1e-4, None), np.clip(b, 1e-4, None)
    return float(((b - a) * np.log(b / a)).sum())


def notas(modelo, t):
    p = modelo.predict_proba(t[COLUMNAS])[:, 1]
    return {"esperaba": p.mean(), "fue": t.tarde.mean(),
            "AUC": roc_auc_score(t.tarde, p), "AP": average_precision_score(t.tarde, p)}


def main():
    entreno, val, nov = envios()
    modelo = arboles().fit(entreno[COLUMNAS], entreno.tarde)
    mitad = np.random.default_rng(0).random(len(val)) < 0.5
    print(pd.DataFrame({"entre dos mitades iguales": {c: psi(val[c][mitad], val[c][~mitad]) for c in NUMEROS},
                        "noviembre": {c: psi(val[c], nov[c]) for c in NUMEROS}}).round(3))
    tarde = nov.fecha.dt.day > 14                          # se entrena con lo visto y se mide con lo siguiente
    otra_vez = arboles().fit(pd.concat([entreno, val, nov[~tarde]])[COLUMNAS], pd.concat([entreno, val, nov[~tarde]]).tarde)
    sin_mirar = arboles().fit(entreno[["km", "kilos", "hora", "lluvia_mm", "centro"]].assign(carga=0.62), entreno.tarde)
    print(pd.DataFrame({"sep y oct": notas(modelo, val), "nov, desde el 15": notas(modelo, nov[tarde]),
                        "reentrenado": notas(otra_vez, nov[tarde]),
                        "sin la carga": notas(sin_mirar, nov[tarde].assign(carga=0.62))}).round(3))


if __name__ == "__main__":
    main()
