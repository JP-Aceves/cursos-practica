"""Crea la tabla Delta lake/silver/lineas a partir del silver en Parquet."""
from comun import SILVER_HISTORICO, sesion

DELTA = "/lake/silver/lineas"

spark = sesion("lineas-delta")
spark.read.parquet(SILVER_HISTORICO).write.format("delta").mode("overwrite").save(DELTA)

print("filas:", spark.read.format("delta").load(DELTA).count())
spark.sql(f"DESCRIBE HISTORY delta.`{DELTA}`").select("version", "operation", "operationMetrics").show(truncate=70)
