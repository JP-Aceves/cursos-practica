"""Construye la estrella en almacen.duckdb a partir de lake/raw/origen/."""
import sys
from pathlib import Path

import duckdb

TABLAS = ["tiendas", "categorias", "productos", "clientes", "pedidos", "lineas_pedido",
          "envios", "devoluciones"]


def conectar(fecha_carga: str, base: str = "almacen.duckdb") -> duckdb.DuckDBPyConnection:
    con = duckdb.connect(base)
    for t in TABLAS:
        con.execute(
            f"CREATE OR REPLACE VIEW o_{t} AS "
            f"SELECT * EXCLUDE (fecha_carga) FROM read_parquet("
            f"'lake/raw/origen/{t}/fecha_carga={fecha_carga}/{t}.parquet', hive_partitioning=true)"
        )
    return con


def ejecutar(con: duckdb.DuckDBPyConnection, *ficheros: str) -> None:
    for f in ficheros:
        con.execute(Path(f).read_text())


def construir(fecha_carga: str) -> None:
    """Reconstruye las dimensiones y el hecho. dim_cliente se crea y se carga con la foto del día."""
    con = conectar(fecha_carga)
    ejecutar(con, "sql/modelo/01_dim_fecha.sql", "sql/modelo/02_dim_tienda.sql",
             "sql/modelo/03_dim_producto.sql", "sql/modelo/04_dim_estado_pedido.sql",
             "sql/modelo/05_dim_cliente_crear.sql")
    con.execute("""
        CREATE OR REPLACE VIEW entrada_clientes AS
        SELECT cliente_id, ciudad, codigo_postal,
               timezone('Europe/Madrid', actualizado_en)::DATE AS cambiado_el
        FROM o_clientes
    """)
    ejecutar(con, "sql/modelo/06_dim_cliente_cargar.sql", "sql/modelo/07_fct_lineas_pedido.sql")
    for tabla in ("dim_fecha", "dim_tienda", "dim_producto", "dim_estado_pedido",
                  "dim_cliente", "fct_lineas_pedido"):
        print(tabla, con.sql(f"SELECT count(*) FROM {tabla}").fetchall()[0][0])


def reconstruir_hecho(fecha_carga: str) -> None:
    """Rehace solo el hecho con las dimensiones tal como están: usa las versiones vigentes en cada día."""
    con = conectar(fecha_carga)
    ejecutar(con, "sql/modelo/07_fct_lineas_pedido.sql")
    print("fct_lineas_pedido", con.sql("SELECT count(*) FROM fct_lineas_pedido").fetchall()[0][0])


if __name__ == "__main__":
    if "--solo-hecho" in sys.argv:
        reconstruir_hecho(sys.argv[1])
    else:
        construir(sys.argv[1])
