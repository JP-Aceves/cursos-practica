"""Pruebas de cero filas del agregado: lo que sale de ventas_mensuales cuadra con el silver."""
from pyspark.sql import functions as F

from comun import SILVER_HISTORICO, sesion

spark = sesion("cuadrar-ventas")
silver = spark.read.parquet(SILVER_HISTORICO)
gold = spark.read.parquet("/lake/gold/ventas_mensuales")

del_silver = silver.agg(
    F.count("*").alias("lineas"),
    F.sum(F.col("cantidad") * F.col("precio_unitario_centimos") - F.col("descuento_centimos")).alias("importe"),
).first()
del_gold = gold.agg(F.sum("lineas").alias("lineas"), F.sum("importe_centimos").alias("importe")).first()

print("líneas: silver", del_silver["lineas"], "| gold", del_gold["lineas"], "| diferencia", del_silver["lineas"] - del_gold["lineas"])
print("importe: silver", del_silver["importe"], "| gold", del_gold["importe"], "| diferencia", del_silver["importe"] - del_gold["importe"])
huerfanas = silver.join(spark.read.parquet("/export/tiendas.parquet"), "tienda_id", "left_anti").count()
print("líneas con una tienda que no existe:", huerfanas)
