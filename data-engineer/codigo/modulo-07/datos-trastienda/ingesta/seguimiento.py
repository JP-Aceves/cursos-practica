"""La tabla de ejecuciones: cuántas filas cargó cada fuente, cuánto tardó y cómo acabó."""
import os
import sqlite3
import time
from datetime import datetime, timezone
from pathlib import Path

CREAR = """CREATE TABLE IF NOT EXISTS ejecuciones (
    run_id TEXT NOT NULL, fecha TEXT NOT NULL, fuente TEXT NOT NULL,
    filas INTEGER, segundos REAL NOT NULL, estado TEXT NOT NULL, registrado_en TEXT NOT NULL)"""


def ruta_por_defecto() -> Path:
    return Path(os.environ.get("TRASTIENDA_SEGUIMIENTO", "/opt/airflow/lake/ejecuciones.sqlite"))


def registrar(fuente, fecha, run_id, filas, segundos, estado, ruta=None) -> None:
    ruta = Path(ruta or ruta_por_defecto())
    ruta.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(ruta, timeout=30) as con:
        con.execute(CREAR)
        con.execute("INSERT INTO ejecuciones VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (run_id, fecha, fuente, filas, round(segundos, 2), estado,
                     datetime.now(timezone.utc).isoformat(timespec="seconds")))


def ejecutar_y_registrar(fuente, fecha, run_id, funcion, ruta=None):
    """Ejecuta funcion(), apunta cuánto tardó y cuántas filas dio, también si falla."""
    inicio = time.perf_counter()
    try:
        resultado = funcion()
    except Exception:
        registrar(fuente, fecha, run_id, None, time.perf_counter() - inicio, "error", ruta)
        raise
    registrar(fuente, fecha, run_id, resultado["filas"], time.perf_counter() - inicio, "ok", ruta)
    return resultado
