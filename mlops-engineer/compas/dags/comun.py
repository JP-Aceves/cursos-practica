"""Lo que comparten los flujos de Compás."""

import os
from datetime import timedelta
from pathlib import Path

from airflow.sdk import get_current_context, task

COMPAS = os.environ["COMPAS"]
PYTHON = f"cd {COMPAS} && .venv/bin/python -m"
HOY = "{{ logical_date.in_tz('Europe/Madrid').to_date_string() }}"
ENTORNO = {
    "COMPAS_HOY": HOY,
    "COMPAS_LISTO": f"datos/listo/{HOY}",
    "COMPAS_SALIDA": f"salida/{HOY}",
    "OMP_NUM_THREADS": "2",  # dos a la vez, sin pelearse por los núcleos
    "MLFLOW_HTTP_REQUEST_MAX_RETRIES": "2",  # fallar pronto; ya reintenta Airflow
    "MLFLOW_HTTP_REQUEST_TIMEOUT": "5",
}


def paso(**mas):
    """Una tarea que ejecuta una orden de compas con la fecha de ese lunes."""
    return task.bash(env=ENTORNO, append_env=True, **mas)


def avisar_fallo(context):
    ti = context["task_instance"]
    print(f"AVISO: ha fallado {ti.dag_id}.{ti.task_id}")


CUIDADOS = {
    "retries": 2,
    "retry_delay": timedelta(minutes=1),
    "on_failure_callback": avisar_fallo,
}


@task.sensor(poke_interval=60, timeout=3 * 3600, mode="reschedule")
def foto():
    """Espera a que llegue la foto de ese lunes, hasta tres horas."""
    lunes = get_current_context()["logical_date"].in_tz("Europe/Madrid")
    nombre = f"socios-{lunes.to_date_string()}.parquet"
    return Path(COMPAS, "datos/crudo", nombre).exists()


@paso(retries=0)  # unos datos rotos no se arreglan repitiendo
def revisar():
    return f"{PYTHON} compas.cambios"
