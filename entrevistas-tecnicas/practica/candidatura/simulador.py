"""Corrige un problema como una prueba en línea y apunta el resultado."""

import argparse
import csv
import json
import subprocess
import sys
import time
from dataclasses import dataclass
from datetime import date
from pathlib import Path

LIMITE = 10.0  # segundos por caso
REGISTRO = Path("registro.csv")
COLUMNAS = ["fecha", "problema", "patron", "minutos", "pasados", "casos"]


@dataclass
class Resultado:
    estado: str  # bien, mal, error o tiempo
    salida: str
    segundos: float


def ejecutar(solucion: Path, caso: dict, limite: float = LIMITE) -> Resultado:
    empieza = time.perf_counter()
    try:
        p = subprocess.run(
            [sys.executable, str(solucion)],
            input=caso["entrada"], text=True, capture_output=True, timeout=limite,
        )
    except subprocess.TimeoutExpired:
        return Resultado("tiempo", "", limite)
    segundos = time.perf_counter() - empieza
    if p.returncode != 0:
        return Resultado("error", p.stderr.strip().splitlines()[-1], segundos)
    bien = p.stdout.split() == caso["salida"].split()
    return Resultado("bien" if bien else "mal", p.stdout.strip(), segundos)


def corregir(carpeta: Path, enviar: bool, limite: float = LIMITE) -> tuple[int, int]:
    datos = json.loads((carpeta / "casos.json").read_text(encoding="utf-8"))
    casos = [("visible", c) for c in datos["visibles"]]
    if enviar:
        casos += [("oculto", c) for c in datos["ocultos"]]
    pasados = 0
    for i, (tipo, caso) in enumerate(casos, start=1):
        r = ejecutar(carpeta / "solucion.py", caso, limite)
        pasados += r.estado == "bien"
        print(f"{i:>2} {tipo:<8}{r.estado:<7}{r.segundos:5.2f} s")
        if tipo == "visible" and r.estado != "bien":
            print("   esperaba:", caso["salida"])
            print("   ha salido:", r.salida)
    return pasados, len(casos)


def apuntar(fila: list, registro: Path = REGISTRO) -> None:
    nuevo = not registro.exists()
    with registro.open("a", newline="", encoding="utf-8") as f:
        escribe = csv.writer(f)
        if nuevo:
            escribe.writerow(COLUMNAS)
        escribe.writerow(fila)


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("carpeta", type=Path)
    p.add_argument("--enviar", type=int, metavar="MINUTOS",
                   help="prueba también los ocultos y apunta los minutos")
    a = p.parse_args()
    pasados, casos = corregir(a.carpeta, a.enviar is not None)
    print(f"{pasados} de {casos}: {100 * pasados // casos} puntos")
    if a.enviar is not None:
        patron = json.loads((a.carpeta / "casos.json").read_text())["patron"]
        hoy = date.today().isoformat()
        apuntar([hoy, a.carpeta.name, patron, a.enviar, pasados, casos])


if __name__ == "__main__":
    main()
