"""Qué mira el modelo entero, y qué dice SHAP de una persona."""

import joblib
import numpy as np
import shap
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance

from puente.datos import RASGOS, cargar, con_prueba, partir
from puente.generar import DATOS

if __name__ == "__main__":
    aprender, probar = partir(cargar())
    probar = con_prueba(probar)
    X, y = probar[RASGOS].astype(float), probar["prueba"]
    m = joblib.load(DATOS / "criba-1.joblib")
    r = permutation_importance(
        m, X, y, n_repeats=30, scoring="roc_auc", random_state=0
    )
    for i in np.argsort(-r.importances_mean):
        media, baila = r.importances_mean[i], r.importances_std[i]
        print(f"{RASGOS[i]:12} {media:+.3f} ± {2 * baila:.3f}")
    fondo = m[0].transform(aprender[RASGOS].astype(float).head(200))
    lineal = shap.LinearExplainer(
        m[-1], shap.maskers.Independent(fondo, max_samples=200)
    )
    una = m[0].transform(X.iloc[[0]])
    print(
        "SHAP:",
        dict(
            zip(
                RASGOS,
                lineal.shap_values(una)[0].round(2).tolist(),
                strict=True,
            )
        ),
    )
    # Con el sexo dentro y el hueco también: ¿a quién le echa la culpa?
    con = aprender.assign(mujer=(aprender["sexo"] == "M"))
    cols = [*RASGOS, "mujer"]
    b = RandomForestClassifier(
        200, min_samples_leaf=50, n_jobs=-1, random_state=0
    ).fit(con[cols].astype(float), con["llamada"])
    pp = probar.assign(mujer=probar["sexo"] == "M")[cols].astype(float)
    r = permutation_importance(
        b,
        pp,
        probar["llamada"],
        n_repeats=10,
        scoring="roc_auc",
        random_state=0,
    )
    for c, v in zip(cols, r.importances_mean, strict=True):
        print(f"  con el sexo dentro: {c:12} {v:+.3f}")
