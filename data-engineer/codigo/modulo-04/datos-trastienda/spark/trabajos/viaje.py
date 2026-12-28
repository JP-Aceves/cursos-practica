"""Historia, viaje en el tiempo y VACUUM de la tabla lake/silver/lineas."""
from comun import sesion

DELTA = "delta.`/lake/silver/lineas`"

spark = sesion("viaje")
spark.sparkContext.setLogLevel("OFF")

spark.sql(f"DESCRIBE HISTORY {DELTA}").selectExpr(
    "version", "operation",
    "operationMetrics['numTargetRowsInserted'] AS insertadas",
    "operationMetrics['numTargetRowsUpdated'] AS actualizadas",
    "operationMetrics['numTargetRowsCopied'] AS copiadas",
).show()

for version in (0, 1, 2, 3):
    filas = spark.sql(f"SELECT count(*) AS n FROM {DELTA} VERSION AS OF {version}").first()["n"]
    entregadas = spark.sql(f"SELECT count(*) AS n FROM {DELTA} VERSION AS OF {version} WHERE estado = 'entregado'").first()["n"]
    print(f"versión {version}: {filas} filas, {entregadas} entregadas")

spark.sql(f"VACUUM {DELTA} DRY RUN").show(truncate=False)
try:
    spark.sql(f"VACUUM {DELTA} RETAIN 0 HOURS")
except Exception as error:
    print(type(error).__name__, error.getCondition() if hasattr(error, "getCondition") else "")
    print(str(error).split("\n")[0][:300])
