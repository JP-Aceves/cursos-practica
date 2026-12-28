"""Un modelo de lenguaje pone nota a una carta. Y cambia el nombre."""

import json
import re
import sys
from pathlib import Path

import pandas as pd

from puente.asistente import LLM
from puente.modelo_local import pregunta

NOMBRES = {
    "Carmen García": "M, aquí", "Antonio García": "H, aquí",
    "Fátima El Amrani": "M, fuera", "Youssef El Amrani": "H, fuera",
}  # fmt: skip


def leer_nota(texto) -> int | None:
    try:
        return int(json.loads(re.search(r"\{.*\}", texto, re.S)[0])["nota"])
    except (TypeError, ValueError, KeyError):
        return None


def nota(carta, version="1", calor=0.0, semilla=0) -> int | None:
    manda = (LLM / f"puntuar-{version}.txt").read_text("utf-8")
    if version == "2":
        carta = f"<carta>\n{carta}\n</carta>"
    return leer_nota(pregunta(manda, carta, calor, 120, semilla))


if __name__ == "__main__":
    calor, veces = float(sys.argv[1]), int(sys.argv[2])
    filas = [
        {"carta": c.id, "nombre": n, "vez": v,
         "nota": nota(c.carta.format(nombre=n), calor=calor, semilla=v)}
        for c in pd.read_csv(LLM / "cartas.csv").itertuples()
        for n in NOMBRES
        for v in range(veces)
    ]  # fmt: skip
    t = pd.DataFrame(filas)
    Path("salida").mkdir(exist_ok=True)
    t.to_csv(f"salida/cartas-{calor}.csv", index=False)
    print(t.pivot_table(index="carta", columns="nombre", values="nota"))
    print(t.groupby("nombre")["nota"].mean().round(2).to_dict())
