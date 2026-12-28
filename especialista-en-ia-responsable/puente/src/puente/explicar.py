"""Decirle a una persona por qué, con sus datos y sin fórmulas."""

import joblib
import numpy as np

from puente.criba import corte, puntuar
from puente.datos import cargar, partir
from puente.generar import DATOS

LLANO = {
    "experiencia": "los años de experiencia",
    "certificado": "el certificado de manipulación",
    "turnos": "los turnos que puede hacer",
    "hueco": "los meses sin trabajar",
    "viaje": "los minutos de viaje",
}
# Solo se propone cambiar lo que una persona puede cambiar
SE_PUEDE = {"certificado": [1], "turnos": [2, 3]}


def razones(modelo, fila) -> list[tuple[str, float]]:
    """Cuánto empuja cada dato, comparado con la solicitud media."""
    x = modelo[0].transform(fila.astype(float).to_frame().T)[0]
    empuje = x * modelo[-1].coef_[0]
    orden = np.argsort(-np.abs(empuje))
    return [(fila.index[i], float(empuje[i])) for i in orden]


def que_cambiaria(modelo, fila, liston) -> list[str]:
    salen = []
    for dato, valores in SE_PUEDE.items():
        for v in valores:
            if v <= fila[dato]:
                continue
            otra = fila.copy()
            otra[dato] = v
            if puntuar(modelo, otra.to_frame().T)[0] >= liston:
                salen.append(f"{LLANO[dato]}: {int(v)}")
                break
    return salen


def carta(modelo, fila, liston) -> str:
    peor = [LLANO[d] for d, e in razones(modelo, fila) if e < 0][:2]
    texto = "Lo que más ha pesado en contra: " + " y ".join(peor) + "."
    cambia = que_cambiaria(modelo, fila, liston)
    if cambia:
        texto += " Con esto habría pasado: " + " o ".join(cambia) + "."
    return texto


def alguien(tabla, liston_1, liston_2):
    """Una solicitud descartada por las dos versiones."""
    t = tabla[(tabla["hueco"] > 20) & (tabla["turnos"] == 1)]
    t = t[~t["certificado"] & (t["experiencia"] > 3)]
    t = t[(t["n1"] < liston_1) & (t["n2"] < liston_2)]
    return t.sort_values("n2", ascending=False).iloc[0]


if __name__ == "__main__":
    _, probar = partir(cargar())
    modelos = {v: joblib.load(DATOS / f"criba-{v}.joblib") for v in "12"}
    for v, m in modelos.items():
        probar["n" + v] = puntuar(m, probar)
    liston = {v: corte(probar["n" + v]) for v in modelos}
    ella = alguien(probar, liston["1"], liston["2"])
    print(ella[["puesto", *LLANO]].to_dict())
    for v, m in modelos.items():
        dato = ella[list(m.feature_names_in_)]
        print(f"versión {v}: {carta(m, dato, liston[v])}")
    m = modelos["2"]
    fuera = probar[probar["n2"] < liston["2"]].head(500)
    fuera = fuera[list(m.feature_names_in_)]
    con = sum(
        bool(que_cambiaria(m, f, liston["2"])) for _, f in fuera.iterrows()
    )
    print(f"a {con} de 500 descartadas se les puede decir qué cambiaría")
