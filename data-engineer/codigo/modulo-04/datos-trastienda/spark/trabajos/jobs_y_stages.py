"""Cuenta los jobs, stages y tasks que lanza un count(), con AQE apagada y encendida."""
import json
import urllib.request

from comun import ESQUEMA, HISTORICO, sesion

spark = sesion("jobs-y-stages")
lineas = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA)


def contar(descripcion: str, aqe: str) -> None:
    spark.conf.set("spark.sql.adaptive.enabled", aqe)
    spark.sparkContext.setJobDescription(descripcion)
    print(descripcion, "->", lineas.count())


contar("count con AQE apagada", "false")
contar("count con AQE encendida", "true")

# La interfaz del driver tiene una API REST mientras la aplicación vive.
base = f"http://localhost:4040/api/v1/applications/{spark.sparkContext.applicationId}"
for job in sorted(json.load(urllib.request.urlopen(base + "/jobs")), key=lambda j: j["jobId"]):
    print(f"job {job['jobId']} | {job['description']} | stages {job['stageIds']} | tasks {job['numTasks']}")
for stage in sorted(json.load(urllib.request.urlopen(base + "/stages")), key=lambda s: s["stageId"]):
    print(f"stage {stage['stageId']} | {stage['status']} | tasks {stage['numTasks']} | lee {stage['inputBytes']} bytes")
