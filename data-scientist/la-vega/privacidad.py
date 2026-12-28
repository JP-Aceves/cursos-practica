"""Cuánto se reconoce a una persona, y si el modelo trata igual a todos."""
import pandas as pd
from sklearn.compose import make_column_transformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from entrenar import X
from logistica import notas
from tabla import NUMEROS, separar, tabla


def k_anonimato(d, columnas):
    """El grupo más pequeño, y cuántos están solos en el suyo."""
    t = d.groupby(columnas, observed=True).size()
    return int(t.min()), int((t == 1).sum()), int(t[t < 5].sum())


def tuberia(columnas):
    """La misma logística, eligiendo las columnas por su tipo."""
    numeros = make_pipeline(SimpleImputer(strategy="median"), StandardScaler())
    return make_pipeline(make_column_transformer(
        (numeros, [c for c in columnas if c in NUMEROS]),
        (OneHotEncoder(handle_unknown="ignore"), [c for c in columnas if c not in NUMEROS])),
        LogisticRegression())


def por_grupo(d, columna, llamadas=200):
    """Con la misma lista, qué le pasa a cada grupo."""
    d = d.assign(llamado=d["p"].rank(ascending=False, method="first") <= llamadas)
    g = d.groupby(columna)
    return pd.DataFrame({
        "clientes": g.size(), "bajas": g["baja"].mean(), "dice": g["p"].mean(),
        "llama_a": g["llamado"].mean(),
        "acierta": d[d["llamado"]].groupby(columna)["baja"].mean(),
        "encuentra": d[d["baja"] == 1].groupby(columna)["llamado"].mean()})


if __name__ == "__main__":
    d = tabla()
    d["mes"] = d["alta"].dt.strftime("%Y-%m")
    for columnas in (["alta", "ciudad", "canal", "caja"], ["mes", "ciudad", "canal", "caja"],
                     ["mes", "ciudad", "caja"]):
        print(columnas, "grupo menor %d · únicos %d · en grupos de menos de 5: %d" % k_anonimato(d, columnas))
    antes, despues = separar(d)
    for nombre, columnas in (("con ciudad", X), ("sin ciudad", [c for c in X if c != "ciudad"])):
        m = tuberia(columnas).fit(antes[columnas], antes["baja"])
        t = despues.assign(p=m.predict_proba(despues[columnas])[:, 1])
        print(nombre, {k: round(float(v), 3) for k, v in notas(t["baja"], t["p"]).items()})
        print(por_grupo(t, "ciudad").round(3).to_string())
