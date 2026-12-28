"""El primer flujo: tres pasos seguidos, cada lunes a las cuatro."""

import os
from datetime import timedelta

import pendulum
from airflow.sdk import dag, task

COMPAS = os.environ["COMPAS"]
PYTHON = f"cd {COMPAS} && .venv/bin/python -m"


@dag(
    schedule="0 4 * * 1",
    start_date=pendulum.datetime(2026, 6, 1, tz="Europe/Madrid"),
    catchup=False,
    tags=["compas"],
)
def primero():
    @task.bash
    def preparar():
        return f"{PYTHON} compas.preparar"

    @task.bash(retries=2, retry_delay=timedelta(seconds=10))
    def registrar():
        return f"{PYTHON} compas.registro 2>/dev/null"

    @task
    def avisar(resultado: str):
        print("modelo listo:", resultado)

    version = registrar()
    preparar() >> version
    avisar(version)


primero()
