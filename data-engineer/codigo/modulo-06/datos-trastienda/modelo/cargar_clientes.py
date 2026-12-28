"""Carga en dim_cliente (SCD tipo 2) los clientes cambiados de un día exportado."""
import sys

import duckdb

SQL_CARGA = open("sql/modelo/06_dim_cliente_cargar.sql").read()


def cargar_dia(con: duckdb.DuckDBPyConnection, dia: str) -> None:
    con.execute(f"""
        CREATE OR REPLACE VIEW entrada_clientes AS
        SELECT DISTINCT
               cliente_id::BIGINT                              AS cliente_id,
               nullif(ciudad, '')                              AS ciudad,
               nullif(codigo_postal, '')                       AS codigo_postal,
               try_cast(actualizado_en AS TIMESTAMP)::DATE     AS cambiado_el
        FROM read_csv('export/{dia}/clientes.csv', all_varchar = true)
    """)
    con.execute(SQL_CARGA)


if __name__ == "__main__":
    con = duckdb.connect("almacen.duckdb")
    for dia in sys.argv[1:]:
        cargar_dia(con, dia)
        print(dia, con.sql("SELECT count(*) FROM dim_cliente").fetchall()[0][0], "versiones")
