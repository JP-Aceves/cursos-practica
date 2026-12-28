"""Ingesta diaria de Trastienda: API, ficheros del día y base operativa a lake/raw/."""
import os
from datetime import timedelta
from pathlib import Path

import pendulum
from airflow.providers.postgres.hooks.postgres import PostgresHook
from airflow.providers.standard.sensors.filesystem import FileSensor
from airflow.sdk import BaseHook, DeadlineAlert, DeadlineReference, SyncCallback, dag, task
from airflow.timetables.interval import CronDataIntervalTimetable

from ingesta import tareas
from ingesta.assets import LAKE_RAW
from ingesta.avisos import AvisoDeFallo, avisar_deadline
from ingesta.seguimiento import ejecutar_y_registrar
from ingesta.ventanas import ventana

LAGO = Path("/opt/airflow/lake/raw")
EXPORT = Path("/opt/airflow/export")
DEADLINE_SEGUNDOS = int(os.environ.get("INGESTA_DEADLINE_SEGUNDOS", "900"))
# 0 quita el plazo: `airflow dags test` de la 3.4.0 falla al acabar si el DAG lleva una Deadline Alert.
PLAZO = [
    DeadlineAlert(
        reference=DeadlineReference.DAGRUN_QUEUED_AT,
        interval=timedelta(seconds=DEADLINE_SEGUNDOS),
        callback=SyncCallback(avisar_deadline, kwargs={"dag_id": "ingesta_trastienda", "segundos": DEADLINE_SEGUNDOS}),
    )
] if DEADLINE_SEGUNDOS > 0 else None
FICHEROS_DEL_DIA = ["pedidos.csv", "lineas_pedido.csv", "clientes.csv", "productos.jsonl"]


@dag(
    schedule=CronDataIntervalTimetable("0 0 * * *", timezone="Europe/Madrid"),
    start_date=pendulum.datetime(2026, 11, 1, tz="Europe/Madrid"),
    catchup=False,
    max_active_runs=1,
    default_args={
        "retries": 3,
        "retry_delay": timedelta(seconds=10),
        "retry_exponential_backoff": True,
        "max_retry_delay": timedelta(minutes=2),
        "execution_timeout": timedelta(minutes=10),
        "on_failure_callback": AvisoDeFallo(),
    },
    deadline=PLAZO,
    tags=["curso", "ingesta"],
)
def ingesta_trastienda():
    @task
    def api_pedidos(data_interval_start=None, data_interval_end=None, run_id=None) -> dict:
        desde, hasta, fecha = ventana(data_interval_start, data_interval_end)
        c = BaseHook.get_connection("trastienda_api")
        base = f"{c.schema}://{c.host}:{c.port}/api/v1"
        return ejecutar_y_registrar(
            "api/pedidos", fecha, run_id,
            lambda: tareas.descargar_pedidos(base, c.password, desde, hasta, LAGO, fecha))

    esperar_export = FileSensor(
        task_id="esperar_export",
        fs_conn_id="fs_default",
        filepath=(
            "/opt/airflow/export/"
            "{{ data_interval_start.in_timezone('Europe/Madrid').strftime('%Y-%m-%d') }}/pedidos.csv"
        ),
        deferrable=True,
        poke_interval=5,
        timeout=60,
    )

    @task
    def listar_ficheros(data_interval_start=None, data_interval_end=None) -> list[str]:
        _, _, fecha = ventana(data_interval_start, data_interval_end)
        return [n for n in FICHEROS_DEL_DIA if (EXPORT / fecha / n).exists()]

    @task
    def cargar_fichero(nombre: str, data_interval_start=None, data_interval_end=None, run_id=None) -> dict:
        _, _, fecha = ventana(data_interval_start, data_interval_end)
        return ejecutar_y_registrar(
            f"ficheros/{nombre}", fecha, run_id, lambda: tareas.cargar_fichero(EXPORT, nombre, fecha, LAGO))

    @task
    def volcar_tabla(tabla: str, data_interval_start=None, data_interval_end=None, run_id=None) -> dict:
        desde, hasta, fecha = ventana(data_interval_start, data_interval_end)
        hook = PostgresHook(postgres_conn_id="trastienda_origen")
        return ejecutar_y_registrar(
            f"operativa/{tabla}", fecha, run_id,
            lambda: tareas.volcar_operativa(hook, tabla, desde, hasta, LAGO, fecha))

    @task(trigger_rule="none_failed", outlets=[LAKE_RAW])
    def resumir(pedidos: dict, ficheros: list[dict], tablas: list[dict], *, outlet_events) -> None:
        total = pedidos["filas"] + sum(f["filas"] for f in ficheros or []) + sum(t["filas"] for t in tablas or [])
        print(f"api: {pedidos}")
        for f in ficheros or []:
            print(f"fichero {f['tabla']}: {f['filas']} filas, nuevas {f['nuevas']}, perdidas {f['perdidas']}")
        for t in tablas or []:
            print(f"operativa {t['tabla']}: {t['filas']} filas")
        outlet_events[LAKE_RAW].extra = {"filas": total, "api": pedidos["filas"], "ficheros": len(ficheros or [])}

    lista = listar_ficheros()
    esperar_export >> lista
    resumir(
        api_pedidos(),
        cargar_fichero.expand(nombre=lista),
        volcar_tabla.expand(tabla=list(tareas.TABLAS_OPERATIVA)),
    )


dag_ingesta = ingesta_trastienda()
