"""Lo que hace cada tarea del DAG, como funciones normales que se prueban sin Airflow."""
import shutil
from datetime import datetime
from pathlib import Path

import duckdb
import pyarrow as pa
import pyarrow.parquet as pq
import requests

from ingesta import api

CLAVES_PEDIDOS = {"pedido_id", "actualizado_en"}

# Las columnas que la ingesta esperaba antes del cambio de esquema del 2026-11-04.
ESPERADAS = {
    "pedidos": {"pedido_id", "cliente_id", "tienda_id", "canal", "estado", "creado_en", "actualizado_en"},
    "lineas_pedido": {"pedido_id", "linea", "producto_id", "cantidad", "precio_unitario", "descuento"},
    "clientes": {"cliente_id", "nombre", "email", "ciudad", "codigo_postal", "creado_en", "actualizado_en"},
    "productos": {"producto_id", "sku", "nombre", "categoria_id", "precio", "activo", "actualizado_en"},
}


def escribir_particion(lago: Path, fuente: str, tabla: str, fecha: str, nombre: str, escribir) -> Path:
    """Rehace lake/raw/<fuente>/<tabla>/fecha=<fecha>/ entera: repetirlo deja lo mismo."""
    destino = lago / fuente / tabla / f"fecha={fecha}"
    provisional = destino.with_name(destino.name + ".tmp")
    shutil.rmtree(provisional, ignore_errors=True)
    provisional.mkdir(parents=True)
    escribir(provisional / nombre)
    shutil.rmtree(destino, ignore_errors=True)
    provisional.rename(destino)
    return destino


def columnas_nuevas_y_perdidas(vistas: set[str], esperadas: set[str]) -> tuple[list[str], list[str]]:
    return sorted(vistas - esperadas), sorted(esperadas - vistas)


def descargar_pedidos(base: str, token: str, desde: datetime, hasta: datetime, lago: Path, fecha: str,
                      sesion=None) -> dict:
    if sesion is None:
        sesion = requests.Session()
        sesion.headers["Authorization"] = f"Bearer {token}"
    filas = list(api.paginas(sesion, "pedidos", desde.isoformat(), hasta.isoformat(), base=base))
    vistas = {k for f in filas for k in f}
    nuevas, perdidas = columnas_nuevas_y_perdidas(vistas, set(api.ESQUEMA_PEDIDOS.names)) if filas else ([], [])
    if filas and set(perdidas) & CLAVES_PEDIDOS:
        raise ValueError(f"La API ya no trae {perdidas}")
    esquema = api.ESQUEMA_PEDIDOS
    for columna in nuevas:  # una columna nueva entra como texto, no se pierde en silencio
        esquema = esquema.append(pa.field(columna, pa.string()))

    def escribir(ruta):
        tabla = pa.Table.from_pylist(
            [{**f, "creado_en": datetime.fromisoformat(f["creado_en"]),
              "actualizado_en": datetime.fromisoformat(f["actualizado_en"])} for f in filas],
            schema=esquema)
        pq.write_table(tabla, ruta)

    escribir_particion(lago, "api", "pedidos", fecha, "pedidos.parquet", escribir)
    return {"filas": len(filas), "columnas_nuevas": nuevas}


def cargar_fichero(export: Path, nombre: str, fecha: str, lago: Path) -> dict:
    """Un fichero del día a bronze: todo como texto, con su origen y la hora de carga."""
    ruta = export / fecha / nombre
    tabla = ruta.stem
    if ruta.suffix == ".csv":
        origen = f"read_csv('{ruta}', all_varchar = true, filename = true)"
        columnas = [c[0] for c in duckdb.sql(f"DESCRIBE SELECT * FROM {origen}").fetchall() if c[0] != "filename"]
    else:
        origen = f"read_json('{ruta}', format = 'newline_delimited', filename = true)"
        columnas = [c[0] for c in duckdb.sql(f"DESCRIBE SELECT * FROM {origen}").fetchall() if c[0] != "filename"]
    seleccion = ", ".join(f'CAST("{c}" AS VARCHAR) AS "{c}"' for c in columnas)

    def escribir(destino):
        duckdb.sql(f"""COPY (SELECT {seleccion}, filename AS _fichero, now() AS _cargado_en
                         FROM {origen}) TO '{destino}' (FORMAT parquet)""")

    carpeta = escribir_particion(lago, "ficheros", tabla, fecha, f"{tabla}.parquet", escribir)
    filas = duckdb.sql(f"SELECT count(*) FROM read_parquet('{carpeta / (tabla + '.parquet')}')").fetchall()[0][0]
    nuevas, perdidas = columnas_nuevas_y_perdidas(set(columnas), ESPERADAS[tabla])
    return {"tabla": tabla, "filas": filas, "columnas": columnas, "nuevas": nuevas, "perdidas": perdidas}


TABLAS_OPERATIVA = {"clientes": "actualizado_en", "productos": "actualizado_en"}


def volcar_operativa(hook, tabla: str, desde: datetime, hasta: datetime, lago: Path, fecha: str) -> dict:
    """Las filas de una tabla del origen cuyo actualizado_en cae en [desde, hasta)."""
    cursor = TABLAS_OPERATIVA[tabla]  # la tabla sale de una lista cerrada, nunca de fuera
    conn = hook.get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(f"SELECT * FROM {tabla} WHERE {cursor} >= %s AND {cursor} < %s ORDER BY 1", (desde, hasta))
            nombres = [d[0] for d in cur.description]
            filas = cur.fetchall()
    finally:
        conn.close()
    columnas = {n: [f[i] for f in filas] for i, n in enumerate(nombres)}
    tabla_arrow = pa.table(columnas) if filas else pa.table({n: pa.array([], pa.string()) for n in nombres})
    escribir_particion(lago, "operativa", tabla, fecha, f"{tabla}.parquet", lambda r: pq.write_table(tabla_arrow, r))
    return {"tabla": tabla, "filas": len(filas)}
