"""Transformación: lanza `dbt build` cada vez que la ingesta termina de escribir el lago."""
from datetime import timedelta

import pendulum
from airflow.providers.standard.operators.bash import BashOperator
from airflow.sdk import dag

from ingesta.assets import LAKE_RAW
from ingesta.avisos import AvisoDeFallo


@dag(
    schedule=[LAKE_RAW],
    start_date=pendulum.datetime(2026, 11, 1, tz="Europe/Madrid"),
    catchup=False,
    max_active_runs=1,
    default_args={
        "retries": 1,
        "retry_delay": timedelta(seconds=30),
        "execution_timeout": timedelta(minutes=10),
        "on_failure_callback": AvisoDeFallo(),
    },
    tags=["curso", "transformacion"],
)
def transformacion_trastienda():
    # Los tests unitarios se quedan para el desarrollo y la CI: en producción sus entradas fijas no aportan.
    BashOperator(
        task_id="dbt_build",
        bash_command="cd /opt/airflow/transformacion && dbt build --profiles-dir . --exclude-resource-type unit_test",
        env={"ALMACEN_DUCKDB": "/opt/airflow/almacen.duckdb"},
        append_env=True,
    )


dag_transformacion = transformacion_trastienda()
