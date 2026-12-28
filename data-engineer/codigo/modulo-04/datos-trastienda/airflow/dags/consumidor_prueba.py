"""DAG de prueba: arranca cuando alguien actualiza el asset del lago, no a una hora."""
import pendulum
from airflow.sdk import dag, task

from ingesta.assets import LAKE_RAW


@dag(schedule=[LAKE_RAW], start_date=pendulum.datetime(2026, 11, 1, tz="Europe/Madrid"), catchup=False,
     tags=["curso", "prueba"])
def consumidor_prueba():
    @task(inlets=[LAKE_RAW])
    def mirar(*, inlet_events) -> dict:
        evento = inlet_events[LAKE_RAW][-1]
        print(f"asset {LAKE_RAW.name} actualizado: {evento.extra}")
        return evento.extra

    mirar()


dag_consumidor = consumidor_prueba()
