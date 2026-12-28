"""¿Encajan todos los papeles entre sí, y con los datos?"""

import re
import sys
from datetime import date
from pathlib import Path

import yaml

from puente.aplicabilidad import leer, no_cuadra
from puente.clasificar import clasificar, inventario
from puente.muestra import rehacer
from puente.puerta import puerta

TOLERANCIA = 0.005


def abrir(carpeta, nombre):
    return yaml.safe_load((carpeta / nombre).read_text(encoding="utf-8"))


def cifras(carpeta, hecho) -> list[str]:
    """La ficha y las medidas, contra la cuenta rehecha."""
    avisos = []
    medidas = abrir(carpeta, "medidas.yaml")["PU-01"]["2"]
    for que in ("acierto_llamadas", "razon_seleccion"):
        if abs(medidas[que] - hecho[que]) > TOLERANCIA:
            avisos.append(
                f"medidas.yaml: {que} {medidas[que]}, sale {hecho[que]:.3f}"
            )
    ficha = (carpeta / "ficha-criba.md").read_text(encoding="utf-8")
    dice = int(re.search(r"cien llamadas, (\d+)", ficha)[1])
    if abs(dice / 100 - hecho["acierto_llamadas"]) > TOLERANCIA:
        avisos.append(
            f"ficha-criba.md: {dice} de cada cien,"
            f" sale {100 * hecho['acierto_llamadas']:.1f}"
        )
    return avisos


def hallazgos(carpeta, hoy) -> list[str]:
    avisos = []
    for h in abrir(carpeta, "hallazgos.yaml"):
        if h["estado"] == "arreglado":
            if not h["comprobado"]:
                avisos.append(
                    f"{h['id']}: arreglado, pero nadie lo comprobó"
                )
        elif not h["responsable"] or not h["para"]:
            avisos.append(
                f"{h['id']}: abierto, sin responsable o sin fecha"
            )
        elif h["para"] < hoy:
            avisos.append(f"{h['id']}: abierto y pasado de fecha")
    return avisos


def puertas(carpeta) -> tuple[list[str], list[str]]:
    """Lo que está mal, y lo que sigue en piloto porque no llega."""
    umbrales = abrir(carpeta, "umbrales.yaml")
    medidas = abrir(carpeta, "medidas.yaml")
    mal, piloto = [], []
    for s in inventario(carpeta / "inventario.yaml"):
        quien = s["id"]
        if quien not in umbrales:
            alto = clasificar(s)[0] == "alto riesgo"
            if alto and s["estado"] == "producción":
                mal.append(f"{quien}: alto riesgo, en marcha y sin mínimos")
            continue
        ultima = list(medidas[quien])[-1]
        _, faltas = puerta(
            s, medidas[quien][ultima], umbrales[quien], carpeta
        )
        lista = mal if s["estado"] == "producción" else piloto
        lista += [f"{quien} «{ultima}»: {f}" for f in faltas]
    return mal, piloto


def revisar(carpeta, hoy) -> dict[str, list[str]]:
    mal, _ = puertas(carpeta)
    return {
        "cifras": cifras(carpeta, rehacer()),
        "controles": no_cuadra(*leer(carpeta)),
        "hallazgos": hallazgos(carpeta, hoy),
        "puertas": mal,
    }


if __name__ == "__main__":
    carpeta = Path(sys.argv[1] if len(sys.argv) > 1 else "papeles")
    todo = revisar(carpeta, date(2026, 12, 27))
    for parte, avisos in todo.items():
        print(f"{parte}: {len(avisos)}")
        for a in avisos:
            print("   ", a)
    for a in puertas(carpeta)[1]:
        print("sigue en piloto,", a)
    sys.exit(any(todo.values()))
