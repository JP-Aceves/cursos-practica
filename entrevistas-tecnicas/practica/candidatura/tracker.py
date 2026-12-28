"""Control de candidaturas: quién no contesta y cuántas te quedan en Google."""

import csv
from dataclasses import dataclass
from datetime import date, timedelta
from pathlib import Path

ESPERA = {"Palantir": 14, "Google": 60}  # días sin noticias antes de mirar
ESPERA_NORMAL = 21                       # valor del curso
LIMITE_GOOGLE = 3                        # candidaturas en 30 días


@dataclass
class Candidatura:
    empresa: str
    puesto: str
    enviada: date
    fase: str = "enviada"


def leer(ruta: Path) -> list[Candidatura]:
    with ruta.open(newline="", encoding="utf-8") as f:
        return [
            Candidatura(
                fila["empresa"], fila["puesto"],
                date.fromisoformat(fila["enviada"]), fila["fase"],
            )
            for fila in csv.DictReader(f)
        ]


def seguimiento(c: Candidatura, hoy: date) -> str | None:
    limite = ESPERA.get(c.empresa, ESPERA_NORMAL)
    dias = (hoy - c.enviada).days
    if c.fase == "enviada" and dias >= limite:
        return f"{c.empresa} · {c.puesto}: {dias} días sin noticias"
    return None


def huecos_en_google(candidaturas: list[Candidatura], hoy: date) -> int:
    recientes = [
        c for c in candidaturas
        if c.empresa == "Google" and hoy - c.enviada < timedelta(days=30)
    ]
    return LIMITE_GOOGLE - len(recientes)


def main() -> None:
    hoy = date.today()
    candidaturas = leer(Path("candidaturas.csv"))
    for c in candidaturas:
        if aviso := seguimiento(c, hoy):
            print(aviso)
    print("Huecos en Google:", huecos_en_google(candidaturas, hoy))


if __name__ == "__main__":
    main()
