"""Los marts de almacen.duckdb como Parquet en lake/gold/, particionados por año y mes (estilo Hive).

Uso: python -m ingesta.exportar_gold            (desde la raíz del repositorio)
Reescribe cada carpeta entera: lo que sale es siempre el estado actual del mart, así que repetirlo no duplica.
"""
import shutil
from pathlib import Path

import duckdb

ALMACEN = Path("almacen.duckdb")
GOLD = Path("lake/gold")
TABLAS = {
    "mart_ventas_diarias": "fecha",
    "fct_lineas_pedido": "fecha_sk",
}


def exportar(tabla: str, fecha: str) -> int:
    destino = GOLD / tabla
    shutil.rmtree(destino, ignore_errors=True)
    GOLD.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect(str(ALMACEN), read_only=True)
    if fecha == "fecha_sk":
        origen = f"""select l.*, f.fecha, year(f.fecha)::int as anio, month(f.fecha)::int as mes
                     from {tabla} l join dim_fecha f using (fecha_sk)"""
    else:
        origen = f"select *, year({fecha})::int as anio, month({fecha})::int as mes from {tabla}"
    con.execute(f"COPY ({origen}) TO '{destino}' (FORMAT parquet, PARTITION_BY (anio, mes), COMPRESSION zstd)")
    return con.execute(f"select count(*) from {tabla}").fetchone()[0]


if __name__ == "__main__":
    for tabla, fecha in TABLAS.items():
        print(f"{tabla}: {exportar(tabla, fecha)} filas")
