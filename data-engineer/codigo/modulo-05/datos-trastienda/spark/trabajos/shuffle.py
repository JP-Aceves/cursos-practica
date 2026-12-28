"""Cuántas tasks salen tras un shuffle según spark.sql.shuffle.partitions y AQE."""
from comun import SILVER_HISTORICO, jobs, sesion

spark = sesion("shuffle")
lineas = spark.read.parquet(SILVER_HISTORICO)


def contar_por_producto(descripcion: str, aqe: str, particiones: str) -> None:
    spark.conf.set("spark.sql.adaptive.enabled", aqe)
    spark.conf.set("spark.sql.shuffle.partitions", particiones)
    spark.sparkContext.setJobDescription(descripcion)
    claves = lineas.groupBy("producto_id").count().count()
    print(f"{descripcion}: {claves} claves")


contar_por_producto("AQE apagada, 200 particiones", "false", "200")
contar_por_producto("AQE apagada, 8 particiones", "false", "8")
contar_por_producto("AQE encendida, 200 particiones", "true", "200")
jobs(spark)
