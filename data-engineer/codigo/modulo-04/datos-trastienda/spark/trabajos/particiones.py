"""Cuántas particiones tiene un DataFrame y cuántas filas hay en cada una."""
from pyspark.sql import functions as F

from comun import ESQUEMA, HISTORICO, SILVER_HISTORICO, sesion

spark = sesion("particiones")
conf = spark.conf

csv = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA)
print("ficheros CSV: 669 | particiones al leerlos:", csv.rdd.getNumPartitions())
print("openCostInBytes =", conf.get("spark.sql.files.openCostInBytes"))

filas = csv.groupBy(F.spark_partition_id().alias("particion")).count().agg(
    F.min("count"), F.expr("percentile(count, 0.5)"), F.max("count")
)
filas.toDF("minimo", "mediana", "maximo").show()

for tamano in ["128m", "32m", "8m"]:
    conf.set("spark.sql.files.maxPartitionBytes", tamano)
    leido = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA)
    print(f"maxPartitionBytes = {tamano}: {leido.rdd.getNumPartitions()} particiones")

conf.set("spark.sql.files.maxPartitionBytes", "128m")
silver = spark.read.parquet(SILVER_HISTORICO)
print("Parquet silver: 3 ficheros |", silver.rdd.getNumPartitions(), "particiones")
