"""Cuatro arreglos para la versión 1 y lo que cuesta cada uno."""

import numpy as np
from fairlearn.postprocessing import ThresholdOptimizer
from fairlearn.reductions import DemographicParity, ExponentiatedGradient
from sklearn.linear_model import LogisticRegression

from puente.criba import corte, entrenar, puntuar
from puente.datos import RASGOS, SIN_HUECO, cargar, con_prueba, partir
from puente.equidad import por_grupo, razon


def linea(nombre, tabla, elegida):
    tabla = tabla.assign(elegida=np.asarray(elegida, bool))
    k = sum(
        c["elegida y apta"][0]
        for c in por_grupo(tabla, tabla["elegida"]).values()
    )
    enc = [
        c["apta y elegida"]
        for c in por_grupo(tabla, tabla["elegida"]).values()
    ]
    print(
        f"{nombre:26} llaman a {tabla['elegida'].mean():.0%}, "
        f"aciertan {k / tabla['elegida'].sum():.1%}, "
        f"razón {razon(tabla):.2f}, "
        f"aptas {enc[0][0] / enc[0][1]:.0%} y {enc[1][0] / enc[1][1]:.0%}"
    )


def por_cupo(puntos, sexo):
    """El mejor 30 % de cada grupo. Decide mirando el sexo."""
    sale = np.zeros(len(puntos), bool)
    for g in ("H", "M"):
        suyo = (sexo == g).to_numpy()
        sale[suyo] = puntos[suyo] >= corte(puntos[suyo])
    return sale


if __name__ == "__main__":
    aprender, probar = partir(cargar())
    probar = con_prueba(probar)
    linea("a mano", probar, probar["llamada"])
    p1 = puntuar(entrenar(aprender, "1"), probar)
    linea("versión 1", probar, p1 >= corte(p1))
    linea("por cupo", probar, por_cupo(p1, probar["sexo"]))
    X, y = aprender[RASGOS].astype(float), aprender["llamada"].astype(int)
    s = aprender["sexo"]
    eg = ExponentiatedGradient(
        LogisticRegression(max_iter=500), DemographicParity(), max_iter=20
    ).fit((X - X.mean()) / X.std(), y, sensitive_features=s)
    Z = (probar[RASGOS].astype(float) - X.mean()) / X.std()
    peg = eg._pmf_predict(Z)[:, 1]
    linea("restricción al entrenar", probar, peg >= corte(peg))
    m = LogisticRegression().fit(
        *(lambda t: (t[SIN_HUECO].astype(float), t["llamada"]))(aprender)
    )
    p = m.predict_proba(probar[SIN_HUECO].astype(float))[:, 1]
    linea("versión 1 sin el hueco", probar, p >= corte(p))
    p2 = puntuar(entrenar(aprender, "2"), probar)
    linea("versión 2: otra etiqueta", probar, p2 >= corte(p2))
    to = ThresholdOptimizer(
        estimator=entrenar(aprender, "1"),
        constraints="true_positive_rate_parity",
        prefit=True, predict_method="predict_proba",
    )  # fmt: skip
    ap = con_prueba(aprender)
    to.fit(
        ap[RASGOS].astype(float),
        ap["prueba"],
        sensitive_features=ap["sexo"],
    )
    XT = probar[RASGOS].astype(float)
    a = to.predict(XT, sensitive_features=probar["sexo"], random_state=0)
    b = to.predict(XT, sensitive_features=probar["sexo"], random_state=1)
    linea("umbral por grupo", probar, a)
    print(
        f"dos sorteos distintos cambian {np.mean(a != b):.1%} de decisiones"
    )
