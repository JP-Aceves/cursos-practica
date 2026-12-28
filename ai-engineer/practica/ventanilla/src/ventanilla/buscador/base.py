"""Conexión, tabla y carga. Cargar dos veces lo mismo deja la tabla igual."""

import json
import os
import sys
from collections.abc import Iterable
from pathlib import Path

import psycopg
from psycopg.rows import DictRow, dict_row
from pydantic import BaseModel

URL = "postgresql://postgres:practica@127.0.0.1:5433/ventanilla"
Conexion = psycopg.Connection[DictRow]


class Fragmento(BaseModel):
    id: str
    documento: str
    titulo: str
    version: str
    vigente: bool
    seccion: str
    texto: str
    pagina: int | None = None


def conectar() -> Conexion:
    return psycopg.connect(os.environ.get("VENTANILLA_BD", URL), row_factory=dict_row)


def crear_tabla(con: Conexion) -> None:
    con.execute(Path(__file__).with_name("esquema.sql").read_bytes())


def leer_articulos(ruta: Path) -> list[Fragmento]:
    return [Fragmento.model_validate(json.loads(linea)) for linea in ruta.read_text().splitlines()]


def cargar(con: Conexion, fragmentos: Iterable[Fragmento]) -> int:
    filas = [f.model_dump() for f in fragmentos]
    with con.transaction(), con.cursor() as cur:
        cur.executemany(
            """INSERT INTO fragmentos (id, documento, titulo, version, vigente, seccion, pagina, texto)
               VALUES (%(id)s, %(documento)s, %(titulo)s, %(version)s, %(vigente)s, %(seccion)s, %(pagina)s, %(texto)s)
               ON CONFLICT (id) DO UPDATE SET titulo = excluded.titulo, version = excluded.version,
                   vigente = excluded.vigente, seccion = excluded.seccion, pagina = excluded.pagina,
                   texto = excluded.texto""", filas)
    return len(filas)


if __name__ == "__main__":
    # uv run python -m ventanilla.buscador.base corpus/articulos.jsonl
    with conectar() as conexion:
        crear_tabla(conexion)
        print(f"{cargar(conexion, leer_articulos(Path(sys.argv[1])))} artículos")
