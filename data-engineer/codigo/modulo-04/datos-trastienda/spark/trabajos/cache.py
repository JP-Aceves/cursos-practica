"""La caché ayuda con dos acciones sobre el mismo DataFrame y estorba con una."""
import json
import time
import urllib.request

from pyspark.sql import functions as F

from comun import ESQUEMA, HISTORICO, sesion

spark = sesion("cache")


def tiempo(texto: str, accion) -> None:
    t0 = time.perf_counter()
    resultado = accion()
    print(f"{texto}: {time.perf_counter() - t0:5.1f} s ({resultado})")


def leer():
    csv = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA)
    return csv.filter(F.col("estado") == "entregado").select("canal", "tienda_id", "cantidad")


leer().count()  # calentamiento: la primera lectura de la JVM siempre es más lenta

sin = leer()
tiempo("sin caché, acción 1", lambda: sin.count())
tiempo("sin caché, acción 2", lambda: sin.groupBy("canal").count().count())

con = leer().cache()
tiempo("con caché, acción 1", lambda: con.count())
tiempo("con caché, acción 2", lambda: con.groupBy("canal").count().count())

base = f"http://localhost:4040/api/v1/applications/{spark.sparkContext.applicationId}"
for rdd in json.load(urllib.request.urlopen(base + "/storage/rdd")):
    print(f"cacheado: {rdd['numCachedPartitions']} particiones, {rdd['memoryUsed'] / 1e6:.0f} MB en memoria, "
          f"{rdd['diskUsed'] / 1e6:.0f} MB en disco")

con.unpersist()
tiempo("una sola acción, sin caché", lambda: leer().groupBy("tienda_id").count().count())
tiempo("una sola acción, con caché", lambda: leer().cache().groupBy("tienda_id").count().count())
