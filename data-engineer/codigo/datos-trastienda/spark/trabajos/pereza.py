"""Cinco transformaciones no cuestan nada; la acción lo cobra todo."""
import time

from pyspark.sql import functions as F

from comun import ESQUEMA, HISTORICO, sesion

spark = sesion("pereza")
t0 = time.perf_counter()


def marca(texto: str) -> None:
    print(f"{time.perf_counter() - t0:6.2f} s  {texto}")


lineas = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA)
marca("leído (solo el plan)")
web = lineas.filter(F.col("canal") == "web")
marca("filter")
con_mes = web.withColumn("mes", F.date_format("creado_en", "yyyy-MM"))
marca("withColumn")
chicas = con_mes.select("pedido_id", "mes", "cantidad")
marca("select")
sin_repetir = chicas.dropDuplicates(["pedido_id"])
marca("dropDuplicates")
por_mes = sin_repetir.groupBy("mes").count()
marca("groupBy")
por_mes.orderBy("mes").show(3)
marca("show (la acción)")
