"""Limpia el histórico de Trastienda: esquema declarado, céntimos, sin repeticiones y con rechazos."""
from pyspark.sql import functions as F

from comun import ESQUEMA, HISTORICO, sesion

SILVER = "/lake/silver/historico"
RECHAZOS = "/lake/silver/historico_rechazos"
EUROS = r"^[0-9]+\.[0-9]{2}$"

spark = sesion("limpiar-historico")

crudo = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA, mode="FAILFAST")

con_motivo = crudo.withColumn(
    "motivo",
    F.when(~F.col("cantidad").rlike("^[0-9]+$"), "cantidad no entera")
    .when(F.col("precio_unitario").startswith("-"), "precio negativo")
    .when(~F.col("precio_unitario").rlike(EUROS), "precio sin formato euros.centimos")
    .when(~F.col("descuento").rlike(EUROS), "descuento sin formato euros.centimos"),
)

# Con ANSI activo, este cast falla si la validación de arriba dejara pasar algo.
validas = (
    con_motivo.filter(F.col("motivo").isNull())
    .drop("motivo")
    .dropDuplicates(["pedido_id", "linea"])
    .withColumn("cantidad", F.col("cantidad").cast("int"))
    .withColumn("precio_unitario_centimos", F.round(F.col("precio_unitario").cast("decimal(12,2)") * 100).cast("long"))
    .withColumn("descuento_centimos", F.round(F.col("descuento").cast("decimal(12,2)") * 100).cast("long"))
    .drop("precio_unitario", "descuento")
)
rechazos = con_motivo.filter(F.col("motivo").isNotNull()).dropDuplicates(["pedido_id", "linea"])

validas.write.mode("overwrite").parquet(SILVER)
rechazos.write.mode("overwrite").parquet(RECHAZOS)

# Se cuenta lo escrito, no lo calculado: leer Parquet no vuelve a pasar por el CSV.
leidas = spark.read.parquet(SILVER)
print("filas leídas del CSV:", crudo.count())
print("válidas escritas:    ", leidas.count())
print("rechazadas escritas: ", spark.read.parquet(RECHAZOS).count())
spark.read.parquet(RECHAZOS).groupBy("motivo").count().orderBy("motivo").show(truncate=False)
leidas.printSchema()
