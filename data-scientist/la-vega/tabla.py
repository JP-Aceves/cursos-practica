"""La tabla para predecir: una fila por cliente, con lo que se sabe el día 28."""
import pandas as pd

NUMEROS = ["incidencias", "pausas", "gasto", "retraso"]
GRUPOS = ["ciudad", "canal", "caja"]
CORTE = "2026-03-01"


def tabla():
    d = pd.read_parquet("datos/clientes.parquet")
    e = pd.read_parquet("datos/entregas.parquet")
    primeras = e[e["semana"] <= 4].groupby("cliente_id")
    d = d.set_index("cliente_id")
    d["gasto"] = primeras["importe"].sum()
    d["retraso"] = primeras["retraso"].mean()
    d["entregas"] = e.groupby("cliente_id").size()   # FUGA: cuenta hasta la semana 12
    return d.sort_values("alta")


def separar(d):
    """Entrena con los clientes antiguos y examina con los que llegaron después."""
    antes, despues = d[d["alta"] < CORTE], d[d["alta"] >= CORTE]
    return antes, despues


if __name__ == "__main__":
    d = tabla()
    antes, despues = separar(d)
    print(len(antes), "para entrenar ·", len(despues), "para el examen")
    print("bajas:", antes["baja"].mean().round(3), despues["baja"].mean().round(3))
    regla = despues["incidencias"] > 0
    print("decir siempre «se queda» acierta", round((despues["baja"] == 0).mean(), 3))
    print("la regla llama a", regla.sum(), "· de ellos se va", despues.loc[regla, "baja"].mean().round(3))
    print("la regla encuentra", (despues.loc[regla, "baja"].sum() / despues["baja"].sum()).round(3))
