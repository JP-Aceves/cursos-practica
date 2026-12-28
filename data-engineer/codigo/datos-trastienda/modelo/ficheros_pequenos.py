"""Los mismos pedidos en un fichero y en uno por día: lo que cuesta abrir cientos de ficheros."""
import glob
import os
import shutil
import statistics
import time

import duckdb

con = duckdb.connect("almacen.duckdb", read_only=True)
shutil.rmtree("lake/demo/pedidos_por_dia", ignore_errors=True)
PEDIDOS = ("SELECT pedido_id, cliente_id, tienda_id, canal, estado, "
           "timezone('Europe/Madrid', creado_en)::DATE AS fecha "
           "FROM read_parquet('lake/raw/origen/pedidos/fecha_carga=2026-11-04/pedidos.parquet')")
con.execute(f"COPY ({PEDIDOS}) TO 'lake/demo/pedidos_por_dia' (FORMAT parquet, PARTITION_BY (fecha))")
con.execute(f"COPY ({PEDIDOS}) TO 'lake/demo/pedidos_uno.parquet' (FORMAT parquet)")

ficheros = glob.glob("lake/demo/pedidos_por_dia/*/*.parquet")
print(len(ficheros), "ficheros,", sum(os.path.getsize(f) for f in ficheros), "bytes frente a 1 fichero,",
      os.path.getsize("lake/demo/pedidos_uno.parquet"), "bytes")

ORIGENES = {
    "673 ficheros": "read_parquet('lake/demo/pedidos_por_dia/*/*.parquet', hive_partitioning=true)",
    "1 fichero": "read_parquet('lake/demo/pedidos_uno.parquet')",
}
for nombre, origen in ORIGENES.items():
    consulta = f"SELECT count(*), count(DISTINCT cliente_id) FROM {origen}"
    duckdb.sql(consulta).fetchall()  # calentamiento
    tiempos = []
    for _ in range(7):
        t0 = time.perf_counter()
        filas = duckdb.sql(consulta).fetchall()
        tiempos.append((time.perf_counter() - t0) * 1000)
    print(f"{nombre}: {statistics.median(tiempos):.1f} ms, {filas[0][0]} pedidos")
