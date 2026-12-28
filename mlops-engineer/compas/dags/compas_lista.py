"""La lista de Olga, cada lunes, con el modelo que esté trabajando."""

import pendulum
from airflow.sdk import dag
from comun import CUIDADOS, PYTHON, foto, paso, revisar


@dag(
    schedule="0 4 * * 1",
    start_date=pendulum.datetime(2026, 6, 29, tz="Europe/Madrid"),
    catchup=False,
    default_args=CUIDADOS,
    tags=["compas"],
)
def compas_lista():
    @paso()
    def lista():
        return f"{PYTHON} compas.lista 2>/dev/null"

    foto() >> revisar() >> lista()


compas_lista()
