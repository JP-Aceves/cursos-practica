"""Primer DAG: ¿está viva Trastienda y cuántos pedidos y clientes cambiaron hoy?"""
import pendulum
import requests
from airflow.sdk import BaseHook, dag, task


def _api():
    c = BaseHook.get_connection("trastienda_api")
    return f"{c.schema}://{c.host}:{c.port}/api/v1", {"Authorization": f"Bearer {c.password}"}


@dag(
    schedule=None,
    start_date=pendulum.datetime(2026, 11, 1, tz="Europe/Madrid"),
    catchup=False,
    tags=["curso"],
)
def hola_trastienda():
    @task
    def salud() -> dict:
        base, _ = _api()
        r = requests.get(f"{base}/salud", timeout=10)
        r.raise_for_status()
        return r.json()

    @task
    def contar(estado: dict, tabla: str) -> int:
        base, cabeceras = _api()
        dia = pendulum.parse(estado["hoy"])  # las 00:00 UTC del día de Trastienda
        r = requests.get(
            f"{base}/{tabla}",
            params={"updated_from": dia.isoformat(), "updated_to": dia.add(days=1).isoformat(), "page_size": 1},
            headers=cabeceras, timeout=10,
        )
        r.raise_for_status()
        return r.json()["total_items"]

    @task
    def informar(estado: dict, pedidos: int, clientes: int) -> None:
        print(f"Trastienda {estado['version']} en {estado['hoy']}: {pedidos} pedidos y {clientes} clientes cambiados")

    estado = salud()
    pedidos = contar.override(task_id="contar_pedidos")(estado, "pedidos")
    clientes = contar.override(task_id="contar_clientes")(estado, "clientes")
    informar(estado, pedidos, clientes)


hola = hola_trastienda()
