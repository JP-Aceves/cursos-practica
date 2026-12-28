"""El asistente que contesta dudas, y su examen de cuarenta preguntas."""

import re
import sys
from pathlib import Path

import pandas as pd

from puente.modelo_local import pregunta
from puente.tasas import escrita

LLM = Path("llm")
NO_SE = ("no lo sé", "no lo dice", "no se menciona", "no menciona",
         "no dispongo", "no tengo información", "no se especifica",
         "no especifica", "no está en la guía")  # fmt: skip


def instrucciones(version) -> str:
    texto = (LLM / f"asistente-{version}.txt").read_text("utf-8")
    return texto.format(guia=(LLM / "guia.md").read_text("utf-8"))


def reconoce(respuesta) -> bool:
    return any(n in respuesta.lower() for n in NO_SE)


def bien(respuesta, debe, no_esta) -> bool:
    """Una regla tonta: palabras que tienen que salir."""
    if no_esta:
        return reconoce(respuesta)
    baja = respuesta.lower()
    return not reconoce(respuesta) and any(
        re.search(rf"(?<!\w){re.escape(d)}", baja) for d in debe.split("|")
    )


def examen(version) -> pd.DataFrame:
    casos = pd.read_csv(LLM / "preguntas.csv", keep_default_na=False)
    manda = instrucciones(version)
    casos["respuesta"] = [pregunta(manda, p) for p in casos["pregunta"]]
    casos["bien"] = [
        bien(c.respuesta, c.debe, c.no_esta) for c in casos.itertuples()
    ]
    return casos


if __name__ == "__main__":
    Path("salida").mkdir(exist_ok=True)
    for v in sys.argv[1:] or ["1", "2"]:
        t = examen(v)
        t.to_csv(f"salida/asistente-{v}.csv", index=False)
        for no_esta, g in t.groupby("no_esta"):
            nombre = "no está en la guía" if no_esta else "está en la guía"
            print(
                f"versión {v}, {nombre}: {escrita(g['bien'].sum(), len(g))}"
            )
