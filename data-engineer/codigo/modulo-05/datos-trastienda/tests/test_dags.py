"""Tres niveles: el DAG carga, la lógica de cada tarea y los datos de lo que escribe."""
import json
from datetime import datetime, timezone
from pathlib import Path

import duckdb
import pytest
import requests
from airflow.dag_processing.dagbag import DagBag

from ingesta import tareas
from ingesta.ventanas import ventana

DAGS = Path(__file__).resolve().parent.parent / "airflow" / "dags"


@pytest.fixture(scope="module")
def dagbag():
    return DagBag(dag_folder=str(DAGS), bundle_path=DAGS, bundle_name="curso")


def test_ningun_dag_falla_al_importar(dagbag):
    assert dagbag.size() >= 2, "el DagBag está vacío: ¿la ruta es la buena?"
    assert dagbag.import_errors == {}


def test_cada_dag_tiene_etiquetas_y_la_ingesta_reintenta(dagbag):
    for dag in dagbag.dags.values():
        assert dag.tags, dag.dag_id
        if "ingesta" in dag.tags:
            assert dag.default_args["retries"] >= 1, dag.dag_id


def test_la_ingesta_tiene_las_tareas_esperadas(dagbag):
    ids = set(dagbag.dags["ingesta_trastienda"].task_ids)
    assert {"api_pedidos", "esperar_export", "listar_ficheros", "cargar_fichero", "volcar_tabla"} <= ids


def test_la_transformacion_espera_al_asset_de_la_ingesta(dagbag):
    dag = dagbag.dags["transformacion_trastienda"]
    assert "dbt_build" in dag.task_ids
    assert "lake_raw_trastienda" in dag.timetable.asset_condition.__repr__()


def utc(*args):
    return datetime(*args, tzinfo=timezone.utc)


def test_la_ventana_no_depende_del_reloj():
    una = ventana(utc(2026, 10, 31, 23), utc(2026, 11, 1, 23))
    otra = ventana(utc(2026, 10, 31, 23), utc(2026, 11, 1, 23))
    assert una == otra and una[2] == "2026-11-01"


def test_el_dia_del_cambio_de_hora_dura_25_horas():
    desde, hasta, fecha = ventana(utc(2026, 10, 24, 22), utc(2026, 10, 25, 23))
    horas = (hasta.astimezone(timezone.utc) - desde.astimezone(timezone.utc)).total_seconds() / 3600
    assert fecha == "2026-10-25" and horas == 25


def test_sin_intervalo_falla():
    with pytest.raises(ValueError):
        ventana(None, None)


def respuesta(cuerpo):
    r = requests.Response()
    r.status_code = 200
    r._content = json.dumps(cuerpo).encode()
    return r


class SesionGrabada:
    def __init__(self, *respuestas):
        self.respuestas = list(respuestas)

    def get(self, url, params=None, timeout=None):
        return self.respuestas.pop(0)


def pedido(i, **extra):
    return {"pedido_id": i, "cliente_id": 1, "tienda_id": 1, "canal": "web", "estado": "pagado", "cupon": None,
            "creado_en": "2026-11-01T10:00:00+00:00", "actualizado_en": "2026-11-01T10:00:00+00:00",
            "lineas": [], **extra}


def descargar(tmp_path, items):
    sesion = SesionGrabada(respuesta({"items": items}), respuesta({"items": []}))
    return tareas.descargar_pedidos("http://x", "t", utc(2026, 10, 31, 23), utc(2026, 11, 1, 23),
                                    tmp_path, "2026-11-01", sesion=sesion)


def test_repetir_la_descarga_deja_la_misma_particion(tmp_path):
    descargar(tmp_path, [pedido(1), pedido(2)])
    descargar(tmp_path, [pedido(1), pedido(2)])
    ficheros = list((tmp_path / "api/pedidos").rglob("*"))
    assert len([f for f in ficheros if f.suffix == ".parquet"]) == 1
    cuenta = duckdb.sql(f"SELECT count(*) FROM read_parquet('{tmp_path}/api/pedidos/*/*.parquet')").fetchall()[0][0]
    assert cuenta == 2


def test_una_columna_nueva_no_se_pierde_en_silencio(tmp_path):
    resultado = descargar(tmp_path, [pedido(1, moneda="EUR")])
    assert resultado["columnas_nuevas"] == ["moneda"]
    valor = duckdb.sql(f"SELECT moneda FROM read_parquet('{tmp_path}/api/pedidos/*/*.parquet')").fetchall()
    assert valor == [("EUR",)]


def test_una_ventana_vacia_escribe_una_particion_con_cero_filas(tmp_path):
    assert descargar(tmp_path, [])["filas"] == 0
    assert (tmp_path / "api/pedidos/fecha=2026-11-01/pedidos.parquet").exists()


def test_un_csv_con_columnas_renombradas_entra_como_texto(tmp_path):
    carpeta = tmp_path / "export" / "2026-11-05"
    carpeta.mkdir(parents=True)
    (carpeta / "pedidos.csv").write_text("pedido_id,canal_venta,cupon\n1,web,\n2,app,X\n", encoding="utf-8")
    resultado = tareas.cargar_fichero(tmp_path / "export", "pedidos.csv", "2026-11-05", tmp_path / "lago")
    assert resultado["filas"] == 2
    assert "canal_venta" in resultado["nuevas"] and "canal" in resultado["perdidas"]
