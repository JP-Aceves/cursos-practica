"""Otro motor lee la misma tabla Iceberg: DuckDB abre los metadatos que le indica el catálogo y se compara con el mart.

Uso: python -m ingesta.iceberg_duckdb [--analista]
"""
import sys

import duckdb

from ingesta.duckdb_s3 import conectar
from ingesta.iceberg_gold import catalogo

CONSULTA = "SELECT count(*), sum(importe_centimos), min(fecha), max(fecha) FROM iceberg_scan('{metadatos}')"


def main(analista: bool) -> None:
    metadatos = catalogo().load_table("gold.ventas_diarias").metadata_location
    con = conectar(analista=analista)
    con.execute("INSTALL iceberg; LOAD iceberg")
    print("metadatos:", metadatos)
    print("iceberg_scan:", con.execute(CONSULTA.format(metadatos=metadatos)).fetchall()[0])
    if not analista:
        mart = duckdb.connect("almacen.duckdb", read_only=True)
        print("mart:        ", mart.execute(
            "SELECT count(*), sum(importe_centimos), min(fecha), max(fecha) FROM mart_ventas_diarias").fetchall()[0])
        print(con.sql(f"SELECT sequence_number, operation, snapshot_id FROM iceberg_snapshots('{metadatos}')"))


if __name__ == "__main__":
    main("--analista" in sys.argv)
