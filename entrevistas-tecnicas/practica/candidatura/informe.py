"""Lee registro.csv y dice qué patrón flojea y qué toca repasar hoy."""

import csv
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

DIAS = [2, 7, 21]  # repasos después de un intento


def leer(ruta: Path) -> list[dict]:
    with ruta.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def por_patron(filas: list[dict]) -> list[tuple[str, int, float, float]]:
    grupos = defaultdict(list)
    for fila in filas:
        grupos[fila["patron"]].append(fila)
    salida = []
    for patron, g in grupos.items():
        puntos = 100 * sum(int(f["pasados"]) for f in g) / sum(int(f["casos"]) for f in g)
        minutos = sum(int(f["minutos"]) for f in g) / len(g)
        salida.append((patron, len(g), puntos, minutos))
    return sorted(salida, key=lambda p: (p[2], -p[3]))


def repasos(filas: list[dict], hoy: date) -> list[str]:
    intentos = defaultdict(list)
    for fila in filas:
        intentos[fila["problema"]].append(fila)
    toca = []
    for problema, g in intentos.items():
        ultimo = max(g, key=lambda f: f["fecha"])
        seguidos = 0
        for f in sorted(g, key=lambda f: f["fecha"], reverse=True):
            if f["pasados"] != f["casos"]:
                break
            seguidos += 1
        if seguidos > len(DIAS):
            continue
        espera = DIAS[max(seguidos - 1, 0)]
        if date.fromisoformat(ultimo["fecha"]) + timedelta(days=espera) <= hoy:
            toca.append(problema)
    return toca


def main() -> None:
    filas = leer(Path("registro.csv"))
    print(f"{'patrón':<14}{'veces':>6}{'puntos':>8}{'minutos':>9}")
    for patron, veces, puntos, minutos in por_patron(filas):
        print(f"{patron:<14}{veces:>6}{puntos:>8.0f}{minutos:>9.0f}")
    print("Hoy toca:", ", ".join(repasos(filas, date.today())) or "nada")


if __name__ == "__main__":
    main()
