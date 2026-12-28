"""El sesgo de la web: filas por task y la task más lenta, con y sin sal."""
import json
import shutil
import urllib.request

from pyspark.sql import functions as F

from comun import SILVER_HISTORICO, sesion

spark = sesion("sal")
shutil.rmtree("/lake/prueba", ignore_errors=True)
lineas = spark.read.parquet(SILVER_HISTORICO)

spark.conf.set("spark.sql.adaptive.enabled", "false")  # sin AQE, para ver el reparto tal cual
base = f"http://localhost:4040/api/v1/applications/{spark.sparkContext.applicationId}"


def resumir_tasks(descripcion: str) -> None:
    """Lee las tasks de la segunda parte del shuffle (la que más lee) con la API REST del driver."""
    etapas = json.load(urllib.request.urlopen(base + "/stages"))
    etapa = max((e for e in etapas if e.get("description") == descripcion), key=lambda e: e["shuffleReadBytes"])
    url = base + f"/stages/{etapa['stageId']}/{etapa['attemptId']}/taskList?length=300&sortBy=-runtime"
    tasks = json.load(urllib.request.urlopen(url))
    con_filas = [(t["taskMetrics"]["shuffleReadMetrics"]["recordsRead"], t["taskMetrics"]["executorRunTime"])
                 for t in tasks if t["taskMetrics"]["shuffleReadMetrics"]["recordsRead"] > 0]
    filas = sorted((f for f, _ in con_filas), reverse=True)
    tiempos = sorted((ms for _, ms in con_filas), reverse=True)
    print(f"{descripcion}: {len(con_filas)} tasks con filas")
    print(f"  filas de las 3 mayores: {filas[:3]}")
    print(f"  ms de las 3 más lentas: {tiempos[:3]} | mediana: {tiempos[len(tiempos) // 2]}")


def ordenar_y_escribir(descripcion: str, df) -> None:
    spark.sparkContext.setJobDescription(descripcion)
    df.sortWithinPartitions("pedido_id", "linea").write.mode("overwrite").parquet("/lake/prueba/" + descripcion[:3])
    resumir_tasks(descripcion)


ordenar_y_escribir("sin sal", lineas.repartition("tienda_id"))
con_sal = lineas.withColumn("sal", (F.rand(seed=1) * 4).cast("int"))
ordenar_y_escribir("con sal", con_sal.repartition("tienda_id", "sal").drop("sal"))
