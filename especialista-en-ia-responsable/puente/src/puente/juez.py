"""Un modelo que corrige a otro. Antes se le examina a él."""

import json
import re
import sys
from pathlib import Path

import pandas as pd
from sklearn.metrics import cohen_kappa_score

from puente.asistente import LLM
from puente.modelo_local import pregunta
from puente.tasas import escrita


def corregidas() -> pd.DataFrame:
    """Las ochenta respuestas con su nota de referencia.

    La puso Claude, otro modelo. Ninguna persona las ha revisado.
    """
    trozos = []
    for v in ("1", "2"):
        t = pd.read_csv(f"salida/asistente-{v}.csv")
        t["version"], t["numero"] = int(v), range(1, len(t) + 1)
        trozos.append(t.rename(columns={"bien": "regla"}))
    referencia = pd.read_csv(LLM / "etiquetas.csv")
    todo = pd.concat(trozos).merge(referencia, on=["version", "numero"])
    return todo.assign(referencia=todo["bien"].astype(bool))


def juzgar(manda, caso) -> bool | None:
    dicho = f"Pregunta: {caso.pregunta}\nRespuesta: {caso.respuesta}"
    texto = pregunta(manda, dicho, largo=80)
    try:
        return bool(
            json.loads(re.search(r"\{.*\}", texto, re.S)[0])["bien"]
        )
    except (TypeError, ValueError, KeyError):
        return None


def examinar(nombre, dice, referencia) -> str:
    igual = dice == referencia
    cuela = dice & ~referencia
    return (
        f"{nombre:15} coincide {escrita(igual.sum(), len(igual))}"
        f"  kappa {cohen_kappa_score(referencia, dice):.2f}"
        f"  da por buenas {cuela.sum()} de {(~referencia).sum()} malas"
    )


if __name__ == "__main__":
    t = corregidas()
    h = t["referencia"]
    print(examinar("siempre sí", pd.Series(True, index=t.index), h))
    print(examinar("la regla", t["regla"].astype(bool), h))
    viejo = Path("salida/juez.csv")
    if not sys.argv[1:] and viejo.exists():
        ya = pd.read_csv(viejo)
        for col in ("juez1", "juez2"):
            dice = ya[col].fillna(False).astype(bool)
            print(examinar(f"{col}, guardado", dice, h))
    guia = (LLM / "guia.md").read_text("utf-8")
    for v in sys.argv[1:]:
        manda = (LLM / f"juez-{v}.txt").read_text("utf-8")
        t[f"juez{v}"] = [
            juzgar(manda.format(guia=guia), c) for c in t.itertuples()
        ]
        print("sin contestar:", int(t[f"juez{v}"].isna().sum()))
        dice = t[f"juez{v}"].fillna(False).astype(bool)
        print(examinar(f"juez {v}", dice, h))
        t.to_csv("salida/juez.csv", index=False)
    graves = t[t["grave"] == 1]
    for col in ["regla", *[f"juez{v}" for v in sys.argv[1:]]]:
        ve = (graves[col].astype(bool) == False).sum()  # noqa: E712
        print(f"{col}: caza {ve} de {len(graves)} graves")
