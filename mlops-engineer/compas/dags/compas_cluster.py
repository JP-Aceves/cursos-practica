"""El mismo entrenamiento, en un pod de Kubernetes con la imagen de Compás."""

import os
from datetime import timedelta

import pendulum
from airflow.providers.cncf.kubernetes.operators.pod import KubernetesPodOperator
from airflow.providers.cncf.kubernetes.secret import Secret
from airflow.sdk import dag, task
from comun import CUIDADOS, HOY
from kubernetes.client import V1ResourceRequirements

ORDEN = """
set -e
python -m compas.traer
python -m compas.cambios
python -m compas.preparar
python -m compas.registro 2>/dev/null
mkdir -p /airflow/xcom
printf '{"version": "%s"}' "$(cat salida/version.txt)" > /airflow/xcom/return.json
"""


@dag(
    schedule=None,
    start_date=pendulum.datetime(2026, 6, 29, tz="Europe/Madrid"),
    default_args=CUIDADOS,
    tags=["compas"],
)
def compas_cluster():
    entrenar = KubernetesPodOperator(
        task_id="entrenar",
        namespace="compas",
        image=os.environ.get("COMPAS_IMAGEN", "compas-entrenar:local"),
        image_pull_policy="IfNotPresent",
        cmds=["sh", "-c", ORDEN],
        env_vars={
            "COMPAS_HOY": HOY,
            "COMPAS_VERSION": "{{ var.value.get('compas_version', 'local') }}",
            "COMPAS_S3": "http://almacen:9000",
            "MLFLOW_TRACKING_URI": "http://mlflow:5000",
            "OMP_NUM_THREADS": "2",
        },
        secrets=[
            Secret("env", "AWS_ACCESS_KEY_ID", "almacen", "usuario"),
            Secret("env", "AWS_SECRET_ACCESS_KEY", "almacen", "clave"),
        ],
        container_resources=V1ResourceRequirements(
            requests={"cpu": "1", "memory": "1Gi"}, limits={"memory": "2Gi"}
        ),
        startup_timeout_seconds=300,
        execution_timeout=timedelta(minutes=20),
        do_xcom_push=True,
        on_finish_action="delete_succeeded_pod",
    )

    @task
    def contar(resultado: dict):
        print("versión registrada:", resultado["version"])

    contar(entrenar.output)


compas_cluster()
