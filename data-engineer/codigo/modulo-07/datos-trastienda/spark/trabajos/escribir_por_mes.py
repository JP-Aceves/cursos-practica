"""Escribe el silver particionado por mes: ficheros pequeños con y sin repartition."""
import shutil
import time
from pathlib import Path

from pyspark.sql import functions as F

from comun import SILVER_HISTORICO, sesion

spark = sesion("escribir-por-mes")
PRUEBA = Path("/lake/prueba")
shutil.rmtree(PRUEBA, ignore_errors=True)

silver = spark.read.parquet(SILVER_HISTORICO).withColumn("mes", F.date_format("creado_en", "yyyy-MM"))


def escribir(nombre: str, df) -> None:
    t0 = time.perf_counter()
    df.write.partitionBy("mes").parquet(str(PRUEBA / nombre))
    segundos = time.perf_counter() - t0
    tamanos = [f.stat().st_size for f in (PRUEBA / nombre).rglob("*.parquet")]
    print(f"{nombre}: {len(tamanos)} ficheros, {sum(tamanos) / 1e6:.0f} MB en total, "
          f"de {min(tamanos) / 1e3:.0f} KB a {max(tamanos) / 1e3:.0f} KB, {segundos:.1f} s")


spark.conf.set("spark.sql.adaptive.enabled", "false")
escribir("sin_repartir_aqe_apagada", silver.dropDuplicates(["pedido_id", "linea"]))
escribir("repartido_por_mes", silver.dropDuplicates(["pedido_id", "linea"]).repartition("mes"))
spark.conf.set("spark.sql.adaptive.enabled", "true")
escribir("sin_repartir_aqe_encendida", silver.dropDuplicates(["pedido_id", "linea"]))
