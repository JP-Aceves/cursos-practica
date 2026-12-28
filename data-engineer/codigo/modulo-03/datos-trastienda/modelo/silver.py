"""Silver: construye silver.pedidos, silver.lineas_pedido y silver.rechazos_lineas desde bronze."""
import duckdb

con = duckdb.connect("almacen.duckdb")
con.execute(open("sql/modelo/10_silver.sql").read())
for tabla in ("pedidos", "lineas_pedido", "rechazos_lineas"):
    print(f"silver.{tabla}", con.sql(f"SELECT count(*) FROM silver.{tabla}").fetchall()[0][0])
for motivo, n in con.sql(
    "SELECT motivo, count(*) FROM silver.rechazos_lineas GROUP BY motivo ORDER BY motivo"
).fetchall():
    print("  rechazo:", motivo, n)
