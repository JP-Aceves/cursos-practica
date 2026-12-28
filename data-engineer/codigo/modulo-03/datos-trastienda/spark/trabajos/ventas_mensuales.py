"""Ventas mensuales por canal y tienda con su ciudad, en Parquet por mes con un fichero por carpeta."""
from pyspark.sql import functions as F

from comun import SILVER_HISTORICO, sesion

GOLD = "/lake/gold/ventas_mensuales"

spark = sesion("ventas-mensuales")

lineas = spark.read.parquet(SILVER_HISTORICO)
tiendas = spark.read.parquet("/export/tiendas.parquet").select("tienda_id", F.col("nombre").alias("tienda"), "ciudad")
importe = F.col("cantidad") * F.col("precio_unitario_centimos") - F.col("descuento_centimos")

ventas = (
    lineas.join(F.broadcast(tiendas), "tienda_id")
    .withColumn("mes", F.date_format("creado_en", "yyyy-MM"))
    .groupBy("mes", "canal", "tienda_id", "tienda", "ciudad")
    .agg(
        F.countDistinct("pedido_id").alias("pedidos"),
        F.count("*").alias("lineas"),
        F.sum(importe).alias("importe_centimos"),
    )
)

# Un fichero por carpeta de mes: sin repartir por mes saldría uno por task y por mes.
ventas.repartition("mes").write.mode("overwrite").partitionBy("mes").parquet(GOLD)

leidas = spark.read.parquet(GOLD)
print("filas del agregado:", leidas.count(), "| meses:", leidas.select("mes").distinct().count())
leidas.filter("mes = '2026-10'").groupBy("ciudad").agg(
    F.sum("pedidos").alias("pedidos"), F.sum("importe_centimos").alias("importe_centimos")
).orderBy(F.desc("importe_centimos")).show(4)
