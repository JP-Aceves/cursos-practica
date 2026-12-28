"""El mismo hecho en dos ficheros Parquet, uno ordenado por fecha y otro mezclado."""
import duckdb
import pyarrow.parquet as pq

con = duckdb.connect("almacen.duckdb", read_only=True)
orden = {"desordenado": "hash(pedido_id, linea)", "ordenado": "fecha_sk, pedido_id, linea"}
for nombre, clave in orden.items():
    con.execute(
        f"COPY (SELECT * FROM fct_lineas_pedido ORDER BY {clave}) "
        f"TO 'lake/demo/hecho_{nombre}.parquet' (FORMAT parquet, ROW_GROUP_SIZE 20000)"
    )

for nombre in orden:
    meta = pq.ParquetFile(f"lake/demo/hecho_{nombre}.parquet").metadata
    columnas = [meta.row_group(0).column(i).path_in_schema for i in range(meta.num_columns)]
    i = columnas.index("fecha_sk")
    print(nombre, "->", meta.num_rows, "filas,", meta.num_row_groups, "grupos de",
          meta.row_group(0).num_rows)
    for g in range(3):
        est = meta.row_group(g).column(i).statistics
        print("  grupo", g, "fecha_sk de", est.min, "a", est.max)

CONSULTA = """SELECT sum(importe_centimos) FROM read_parquet('lake/demo/hecho_{n}.parquet')
WHERE fecha_sk >= 20261001 AND fecha_sk < 20261101"""
for nombre in orden:
    plan = duckdb.sql("EXPLAIN ANALYZE " + CONSULTA.format(n=nombre)).fetchall()[0][1]
    lineas = [l.strip("│ ").rstrip(" │") for l in plan.splitlines()
              if "Data Read" in l or "Row Groups" in l]
    print(nombre, lineas)
