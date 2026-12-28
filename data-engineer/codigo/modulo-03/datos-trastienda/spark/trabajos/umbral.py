"""A partir de qué tamaño deja Spark de hacer broadcast solo: dos tablas, una por debajo de 10 MiB y otra por encima."""
import contextlib
import io
import shutil
from pathlib import Path

from pyspark.sql import functions as F

from comun import SILVER_HISTORICO, sesion

spark = sesion("umbral")
shutil.rmtree("/lake/prueba", ignore_errors=True)
lineas = spark.read.parquet(SILVER_HISTORICO)

for nombre, filas in [("pequena", 100_000), ("grande", 1_000_000)]:
    ruta = f"/lake/prueba/{nombre}"
    spark.range(filas).select(F.col("id").cast("int").alias("producto_id"), F.md5(F.col("id").cast("string")).alias("texto")).write.parquet(ruta)
    megas = sum(f.stat().st_size for f in Path(ruta).rglob("*.parquet")) / 2**20
    salida = io.StringIO()
    with contextlib.redirect_stdout(salida):
        lineas.join(spark.read.parquet(ruta), "producto_id").explain()
    estrategia = "BroadcastHashJoin" if "BroadcastHashJoin" in salida.getvalue() else "SortMergeJoin"
    print(f"{nombre}: {filas} filas, {megas:.1f} MiB en disco -> {estrategia}")
