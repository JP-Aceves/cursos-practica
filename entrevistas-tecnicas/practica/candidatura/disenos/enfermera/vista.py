"""Una sola pantalla para la enfermera: medicación copiada de noche, alergias en directo."""

import sqlite3
from collections.abc import Callable

Farmacia = Callable[[], list[tuple[str, str]]]     # (paciente, medicamento)
Alergias = Callable[[str], list[str]]              # paciente -> alergias


def crear() -> sqlite3.Connection:
    db = sqlite3.connect(":memory:")
    db.execute("create table medicacion (paciente text, medicamento text, origen text, copiado text)")
    return db


def copiar_de_noche(db: sqlite3.Connection, fuentes: dict[str, Farmacia], hoy: str) -> list[str]:
    """Copia cada fuente. Si una falla, conserva su copia anterior y lo dice."""
    fallan = []
    for origen, leer in fuentes.items():
        try:
            filas = leer()
        except ConnectionError:
            fallan.append(origen)
            continue
        with db:
            db.execute("delete from medicacion where origen = ?", (origen,))
            db.executemany("insert into medicacion values (?, ?, ?, ?)",
                           [(p, m, origen, hoy) for p, m in filas])
    return fallan


def ver(db: sqlite3.Connection, alergias: dict[str, Alergias], paciente: str) -> dict:
    medicacion = db.execute(
        "select medicamento, origen, copiado from medicacion where paciente = ? order by medicamento",
        (paciente,)).fetchall()
    encontradas, sin_respuesta = set(), []
    for origen, preguntar in alergias.items():
        try:
            encontradas.update(preguntar(paciente))
        except ConnectionError:
            sin_respuesta.append(origen)
    return {"medicacion": medicacion, "alergias": sorted(encontradas),
            "sin_respuesta": sin_respuesta}
