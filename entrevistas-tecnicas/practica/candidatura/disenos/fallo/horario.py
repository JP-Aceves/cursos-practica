"""Horario semanal de una biblioteca. Tiene un fallo a propósito."""

DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]


def leer(texto: str) -> dict[str, list[tuple[int, int]]]:
    """«lunes 9-14 16-20» por línea."""
    horario = dict.fromkeys(DIAS, [])
    for linea in texto.strip().splitlines():
        dia, *tramos = linea.split()
        for tramo in tramos:
            abre, cierra = map(int, tramo.split("-"))
            horario[dia].append((abre, cierra))
    return horario


def abierta(horario: dict[str, list[tuple[int, int]]], dia: str, hora: int) -> bool:
    return any(abre <= hora < cierra for abre, cierra in horario[dia])
