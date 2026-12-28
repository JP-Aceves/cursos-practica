"""Qué estrategia de join elige Spark con la tabla de tiendas, con y sin pista."""
import contextlib
import io

from pyspark.sql import functions as F

from comun import SILVER_HISTORICO, sesion

spark = sesion("joins")
lineas = spark.read.parquet(SILVER_HISTORICO)
tiendas = spark.read.parquet("/export/tiendas.parquet")
print("filas de tiendas:", tiendas.count(), "| umbral:", spark.conf.get("spark.sql.autoBroadcastJoinThreshold"))


def nodos_de_join(titulo: str, df) -> None:
    salida = io.StringIO()
    with contextlib.redirect_stdout(salida):
        df.explain()
    print(titulo)
    for linea in salida.getvalue().splitlines():
        if any(n in linea for n in ("Join", "Exchange", "Sort ")):
            print("   ", linea.strip()[:100])


nodos_de_join("1) de serie:", lineas.join(tiendas, "tienda_id"))
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", "-1")
nodos_de_join("2) umbral -1:", lineas.join(tiendas, "tienda_id"))
nodos_de_join("3) umbral -1 y F.broadcast:", lineas.join(F.broadcast(tiendas), "tienda_id"))
