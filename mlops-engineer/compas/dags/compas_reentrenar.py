"""Un modelo nuevo cada lunes, una puerta y una persona que decide."""

import json
from datetime import timedelta

import pendulum
from airflow.providers.standard.operators.hitl import ApprovalOperator
from airflow.sdk import dag
from comun import CUIDADOS, PYTHON, foto, paso, revisar

VERSION = "{{ ti.xcom_pull('registrar')['version'] }}"


@dag(
    schedule="0 4 * * 1",
    start_date=pendulum.datetime(2026, 6, 29, tz="Europe/Madrid"),
    catchup=False,
    max_active_runs=2,
    default_args=CUIDADOS,
    tags=["compas"],
)
def compas_reentrenar():
    @paso()
    def preparar():
        return f"{PYTHON} compas.preparar"

    @paso(
        output_processor=json.loads,
        execution_timeout=timedelta(minutes=20),
    )
    def registrar():
        return f"{PYTHON} compas.registro 2>/dev/null"

    @paso(skip_on_exit_code=99)
    def puerta():
        return f"{PYTHON} compas.puerta {VERSION} 2>/dev/null"

    decidir = ApprovalOperator(
        task_id="decidir",
        subject="¿Cambiamos el modelo de Compás?",
        body="{{ ti.xcom_pull('puerta') }}",
        response_timeout=timedelta(hours=48),
        defaults="Reject",
    )

    @paso()
    def subir():
        return f"{PYTHON} compas.promocion subir {VERSION}"

    foto() >> revisar() >> preparar() >> registrar() >> puerta() >> decidir >> subir()


compas_reentrenar()
