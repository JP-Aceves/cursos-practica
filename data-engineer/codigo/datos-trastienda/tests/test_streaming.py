"""Pruebas del productor y del consumidor: las que no necesitan Kafka corren siempre; la del almacén, si está arriba."""
import os
import random

import pytest

pytest.importorskip("confluent_kafka")
psycopg = pytest.importorskip("psycopg")

from streaming import consumidor, productor  # noqa: E402


class Mensaje:
    """Lo mínimo de un mensaje de Kafka que usa `consumidor.fila`."""

    def __init__(self, evento: dict, particion: int, posicion: int):
        import json
        self._valor = json.dumps(evento)
        self._particion, self._posicion = particion, posicion

    def value(self):
        return self._valor

    def partition(self):
        return self._particion

    def offset(self):
        return self._posicion


def test_el_evento_es_el_mismo_con_la_misma_semilla():
    a = productor.evento(random.Random(7), 9_000_001)
    b = productor.evento(random.Random(7), 9_000_001)
    assert {k: a[k] for k in ("evento_id", "cliente_id", "importe_centimos")} == {
        k: b[k] for k in ("evento_id", "cliente_id", "importe_centimos")}
    assert a["tipo"] == "pedido_creado"


def test_la_fila_lleva_particion_y_posicion():
    e = productor.evento(random.Random(1), 9_000_001)
    fila = consumidor.fila(Mensaje(e, particion=2, posicion=41))
    assert fila[0] == e["evento_id"] and fila[-2:] == (2, 41)


@pytest.fixture
def almacen():
    dsn = os.environ.get("ALMACEN_DSN", consumidor.DSN)
    try:
        conexion = psycopg.connect(dsn, autocommit=True, connect_timeout=2)
    except psycopg.OperationalError:
        pytest.skip("el almacén no está arriba")
    conexion.execute(consumidor.DDL)
    conexion.execute("DELETE FROM eventos_pedido WHERE pedido_id >= 9000000000")
    yield conexion
    conexion.execute("DELETE FROM eventos_pedido WHERE pedido_id >= 9000000000")
    conexion.close()


def test_guardar_dos_veces_el_mismo_lote_no_duplica(almacen):
    semilla = random.Random(3)
    mensajes = [Mensaje(productor.evento(semilla, 9_000_000_000 + i), 0, i) for i in range(5)]
    assert consumidor.guardar(almacen, mensajes, ingenuo=False) == 5
    assert consumidor.guardar(almacen, mensajes, ingenuo=False) == 0
    cuenta = almacen.execute("SELECT count(*) FROM eventos_pedido WHERE pedido_id >= 9000000000").fetchone()[0]
    assert cuenta == 5
