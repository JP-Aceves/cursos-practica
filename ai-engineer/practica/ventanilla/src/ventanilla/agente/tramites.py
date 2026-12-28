"""Lo que se puede hacer con una solicitud. Aquí viven las reglas: ni en el prompt ni en el modelo."""

import json
from pathlib import Path
from typing import Literal

import psycopg
from psycopg.rows import DictRow

Conexion = psycopg.Connection[DictRow]
Tramite = Literal["cambio_de_grupo", "certificado", "beca", "devolucion", "titulo", "anulacion_de_matricula"]
POR_PAGINA = 5


class NoSePuede(Exception):
    """El mensaje lo lee el modelo: dice qué ha pasado y cómo seguir."""


def crear_tabla(con: Conexion, datos: Path | None = None) -> None:
    con.execute(Path(__file__).with_name("solicitudes.sql").read_bytes())
    for linea in datos.read_text().splitlines() if datos else []:
        con.execute("""INSERT INTO solicitudes (id, estudiante, tramite, estado, creada, detalle)
                       VALUES (%(id)s, %(estudiante)s, %(tramite)s, %(estado)s, %(creada)s, %(detalle)s)
                       ON CONFLICT (id) DO NOTHING""", json.loads(linea))


def buscar(con: Conexion, estudiante: str, pagina: int = 1) -> list[DictRow]:
    return con.execute("""SELECT id, tramite, estado, creada::text, detalle FROM solicitudes
                          WHERE estudiante = %s ORDER BY creada DESC, id LIMIT %s OFFSET %s""",
                       (estudiante, POR_PAGINA, (pagina - 1) * POR_PAGINA)).fetchall()


def crear(con: Conexion, estudiante: str, tramite: Tramite, detalle: str, clave: str) -> str:
    """Con la misma clave no crea otra: devuelve la que ya hizo."""
    fila = con.execute("""INSERT INTO solicitudes (id, estudiante, tramite, detalle, clave)
                          VALUES ('SOL-' || lpad(nextval('solicitudes_num')::text, 4, '0'), %s, %s, %s, %s)
                          ON CONFLICT (clave) DO UPDATE SET clave = excluded.clave RETURNING id""",
                       (estudiante, tramite, detalle, clave)).fetchone()
    assert fila
    return str(fila["id"])


def anular(con: Conexion, solicitud_id: str, estudiante: str) -> str:
    fila = con.execute("SELECT estado FROM solicitudes WHERE id = %s AND estudiante = %s",
                       (solicitud_id, estudiante)).fetchone()
    if fila is None:
        raise NoSePuede(f"No hay ninguna solicitud {solicitud_id} a nombre de {estudiante}. "
                        "Usa solicitud_buscar para ver las suyas.")
    if fila["estado"] == "resuelta":
        raise NoSePuede(f"No se puede anular {solicitud_id}: ya está resuelta.")
    con.execute("UPDATE solicitudes SET estado = 'anulada' WHERE id = %s", (solicitud_id,))
    return f"Solicitud {solicitud_id} anulada."
