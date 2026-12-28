"""Carga el modelo y escribe la lista de llamadas, con su motivo."""
import json
from pathlib import Path

import joblib

from decidir import explicar
from tabla import separar, tabla

MOTIVOS = {"incidencias": "ha tenido incidencias", "pausas": "ha pausado la caja",
           "canal_redes": "llegó por redes", "gasto": "su gasto del primer mes"}


def motivo(m, cliente):
    empuja = explicar(m, cliente)
    return "; ".join(MOTIVOS[c] for c in empuja[empuja > .1].index if c in MOTIVOS) or "varios, ninguno claro"


def lista(clientes, llamadas=200):
    m = joblib.load("modelos/bajas.joblib")
    ficha = json.loads(Path("modelos/bajas.json").read_text())
    faltan = set(ficha["columnas"]) - set(clientes)
    assert not faltan, f"faltan columnas: {faltan}"
    X = clientes[ficha["columnas"]]
    t = X.assign(probabilidad=m.predict_proba(X)[:, 1].round(3)).nlargest(llamadas, "probabilidad")
    t["motivo"] = [motivo(m, X.loc[[i]]) for i in t.index]
    return t[["probabilidad", "motivo"]]


if __name__ == "__main__":
    _, nuevos = separar(tabla())
    t = lista(nuevos)
    t.to_csv("lista.csv")
    print(t.head(5).to_string(), "\n", t["motivo"].value_counts().to_string())
