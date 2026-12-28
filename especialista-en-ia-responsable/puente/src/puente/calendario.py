"""Las fechas son datos: ya cambiaron una vez."""

import sys
from datetime import date

FECHAS = [  # texto consolidado a 27 de julio de 2026, artículos 111 y 113
    (date(2025, 2, 2), "prohibiciones (art. 5) y alfabetización (art. 4)"),
    (date(2025, 8, 2), "modelos de uso general nuevos"),
    (date(2026, 8, 2), "transparencia (art. 50)"),
    (date(2026, 12, 2), "imágenes sexuales falsas (art. 5.1 ba y bb)"),
    (date(2026, 12, 2), "marcar lo generado, sistemas de antes (50.2)"),
    (date(2027, 8, 2), "modelos de uso general de antes de agosto de 2025"),
    (date(2027, 12, 2), "alto riesgo del anexo III"),
    (date(2028, 8, 2), "alto riesgo dentro de productos (anexo I)"),
]


def exigible(dia: date) -> list[tuple[bool, date, str]]:
    return [(desde <= dia, desde, que) for desde, que in FECHAS]


if __name__ == "__main__":
    dia = date.fromisoformat(sys.argv[1]) if sys.argv[1:] else date.today()
    for ya, desde, que in exigible(dia):
        print("ya " if ya else "no ", desde, que)
