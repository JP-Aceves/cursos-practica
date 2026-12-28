"""repartition baraja con un shuffle; coalesce solo junta particiones vecinas."""
from comun import SILVER_HISTORICO, sesion

spark = sesion("repartir")
lineas = spark.read.parquet(SILVER_HISTORICO).select("pedido_id", "producto_id")
print("al leer:", lineas.rdd.getNumPartitions(), "particiones")

mas = lineas.repartition(8)
mas.explain()
print("repartition(8):", mas.rdd.getNumPartitions(), "particiones")

menos = lineas.coalesce(2)
menos.explain()
print("coalesce(2):", menos.rdd.getNumPartitions(), "particiones")

todas = lineas.coalesce(8)
print("coalesce(8) desde 3:", todas.rdd.getNumPartitions(), "particiones")
