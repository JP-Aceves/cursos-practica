"""Riesgos, controles y pruebas: lo primero que mira quien audita."""

from pathlib import Path

import pandas as pd

ACEPTABLE = 6  # lo fija la dirección antes de puntuar


def leer(carpeta=Path("papeles")):
    riesgos = pd.read_csv(carpeta / "riesgos.csv", keep_default_na=False)
    riesgos["nivel"] = riesgos["probabilidad"] * riesgos["impacto"]
    riesgos["controles"] = riesgos["controles"].str.split()
    lista = pd.read_csv(
        carpeta / "aplicabilidad.csv", keep_default_na=False
    )
    return riesgos, lista


def no_cuadra(riesgos, lista, raiz=Path(".")) -> list[str]:
    avisos = []
    for r in riesgos.itertuples():
        if r.nivel > ACEPTABLE and not r.controles:
            avisos.append(f"{r.id}: nivel {r.nivel} y ningún control")
    usados = set(riesgos["controles"].explode().dropna())
    for c in lista.itertuples():
        if not c.por_que:
            avisos.append(f"{c.control}: no dice por qué")
        if c.aplica == "si":
            if c.control not in usados and "artículo" not in c.por_que:
                avisos.append(f"{c.control}: no trata ningún riesgo")
            if not c.prueba:
                avisos.append(f"{c.control}: sin prueba")
            elif not (raiz / c.prueba).exists():
                avisos.append(f"{c.control}: no existe {c.prueba}")
    for falta in sorted(usados - set(lista["control"])):
        avisos.append(f"{falta}: lo usa un riesgo y no está en la lista")
    return avisos


if __name__ == "__main__":
    for a in no_cuadra(*leer()) or ["todo cuadra"]:
        print(a)
