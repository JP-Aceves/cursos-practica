"""Los cuatro planes de Catalyst para una consulta con un join y un filtro."""
import contextlib
import io

from comun import SILVER_HISTORICO, sesion

spark = sesion("catalyst")
spark.read.parquet(SILVER_HISTORICO).createOrReplaceTempView("lineas")
spark.read.parquet("/export/tiendas.parquet").createOrReplaceTempView("tiendas")

consulta = spark.sql("""
    SELECT t.ciudad, count(*) AS lineas
    FROM lineas AS l JOIN tiendas AS t ON l.tienda_id = t.tienda_id
    WHERE l.estado = 'entregado'
    GROUP BY t.ciudad
""")
salida = io.StringIO()
with contextlib.redirect_stdout(salida):
    consulta.explain(mode="extended")

for linea in salida.getvalue().splitlines():
    if linea.startswith("==") or any(n in linea for n in ("Filter", "Join", "Project", "Relation", "Aggregate", "FileScan")):
        print(linea.rstrip()[:100])
