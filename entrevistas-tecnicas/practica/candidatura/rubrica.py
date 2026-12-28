"""Historial de simulacros: qué criterio entrenar ahora."""
import csv
import sys
from statistics import mean

CRITERIOS = ["comunicacion", "problema", "codigo", "pruebas"]


def leer(lineas) -> list[dict]:
    filas = list(csv.DictReader(lineas))
    for fila in filas:
        for c in CRITERIOS:
            nota = int(fila[c])
            if not 1 <= nota <= 4:
                raise ValueError(f"{fila['fecha']}, {c}: {nota} no está entre 1 y 4")
            fila[c] = nota
    return filas


def medias(filas: list[dict], ultimos: int = 3) -> dict[str, float]:
    return {c: mean(f[c] for f in filas[-ultimos:]) for c in CRITERIOS}


def punto_debil(filas: list[dict]) -> str:
    m = medias(filas)
    return min(CRITERIOS, key=m.get)


if __name__ == "__main__":
    ruta = sys.argv[1] if len(sys.argv) > 1 else "simulacros.csv"
    with open(ruta, encoding="utf-8", newline="") as f:
        filas = leer(f)
    for criterio, media in medias(filas).items():
        print(f"{criterio:<13} {'#' * round(media * 4):<16} {media:.1f}")
    print("Entrena:", punto_debil(filas))
