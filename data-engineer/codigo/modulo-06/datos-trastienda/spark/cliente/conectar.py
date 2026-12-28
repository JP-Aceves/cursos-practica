"""Un cliente de Spark Connect: el código corre en el Mac y el plan se ejecuta en el contenedor."""
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.remote("sc://localhost:47332").getOrCreate()
print(type(spark))
print("versión del servidor:", spark.version)

lineas = spark.read.format("delta").load("/lake/silver/lineas")
print("filas:", lineas.count())
lineas.groupBy("canal").agg(F.count("*").alias("lineas")).orderBy("canal").show()

for intento in ("spark.sparkContext", "lineas.rdd"):
    try:
        eval(intento)
    except Exception as error:
        print(intento, "->", type(error).__name__, str(error).split("\n")[0][:120])
