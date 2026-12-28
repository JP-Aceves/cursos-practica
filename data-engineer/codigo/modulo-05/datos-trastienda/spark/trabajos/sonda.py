"""Dice con qué versiones corre Spark y los valores por defecto que usan las clases."""
import sys

from comun import sesion

spark = sesion("sonda")
jvm = spark._jvm  # solo para esta sonda: es la puerta interna a la JVM
print("Spark", spark.version, "| master", spark.sparkContext.master)
print("Scala", jvm.scala.util.Properties.versionNumberString(), "| Java", jvm.java.lang.System.getProperty("java.version"),
      "| Python", sys.version.split()[0])
print("paralelismo por defecto:", spark.sparkContext.defaultParallelism)
for clave in ["spark.sql.shuffle.partitions", "spark.sql.files.maxPartitionBytes",
              "spark.sql.autoBroadcastJoinThreshold", "spark.sql.ansi.enabled",
              "spark.sql.adaptive.enabled"]:
    print(clave, "=", spark.conf.get(clave))
