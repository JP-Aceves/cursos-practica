"""Lo que comparten los trabajos de Spark: la ruta del histórico, su esquema y la sesión."""
import json
import urllib.request

from pyspark.sql import SparkSession

HISTORICO = "/export/historico"
SILVER_HISTORICO = "/lake/silver/historico"

# Las tres columnas con defectos llegan como texto: se validan antes de convertirlas.
ESQUEMA = (
    "pedido_id long, linea int, creado_en timestamp, canal string, tienda_id int, "
    "cliente_id long, estado string, producto_id int, categoria_id int, "
    "cantidad string, precio_unitario string, descuento string"
)


def sesion(nombre: str) -> SparkSession:
    return SparkSession.builder.appName(nombre).getOrCreate()


def jobs(spark: SparkSession) -> None:
    """Imprime los jobs de la aplicación viva y las tasks de cada stage, con la API REST del driver."""
    base = f"http://localhost:4040/api/v1/applications/{spark.sparkContext.applicationId}"
    stages = {s["stageId"]: s for s in json.load(urllib.request.urlopen(base + "/stages"))}
    for job in sorted(json.load(urllib.request.urlopen(base + "/jobs")), key=lambda j: j["jobId"]):
        if "description" in job:  # sin descripción son los jobs que listan ficheros
            tasks = [stages[i]["numTasks"] for i in job["stageIds"] if stages[i]["status"] != "SKIPPED"]
            escrito = sum(stages[i]["shuffleWriteBytes"] for i in job["stageIds"])
            print(f"job {job['jobId']} | {job['description']} | tasks por stage {tasks} | shuffle escrito {escrito} bytes")
