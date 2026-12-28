"""Comprueba que tu base da las mismas cifras que los apuntes. Hace falta el contenedor en marcha."""
from pathlib import Path

import psycopg
import pytest

SQL = Path(__file__).parent.parent
CONEXION = "host=localhost port=5433 dbname=cumbre user=cumbre password=cumbre"


@pytest.fixture
def base():
    """Cada prueba trabaja en una transacción que se deshace: nada de lo que hace se queda."""
    with psycopg.connect(CONEXION) as conexion:
        yield conexion
        conexion.rollback()


def uno(base, sql):
    return base.execute(sql).fetchone()[0]


def lanzar(base, ruta):
    """Ejecuta un fichero con varias órdenes y devuelve las filas de la última consulta."""
    cursor = base.execute((SQL / ruta).read_text())
    filas = []
    while True:
        if cursor.description:
            filas = cursor.fetchall()
        if not cursor.nextset():
            return filas


def test_los_datos_son_los_del_curso(base):
    assert uno(base, "select count(*) from origen.pedidos") == 109_240
    assert uno(base, "select count(*) from origen.lineas") == 171_293


def test_la_estrella_no_pierde_ni_repite(base):
    assert uno(base, "select count(*) from bi.hechos_ventas") == 171_293


def test_las_ventas_de_noviembre(base):
    total = uno(base, "select sum(importe) from bi.hechos_ventas where fecha >= '2026-11-01'")
    assert round(total) == 1_046_848


def test_un_informe_viejo_no_cambia(base):
    escalada = uno(base, """select sum(importe) from bi.hechos_ventas join bi.dim_producto using (producto_clave)
                            where categoria = 'Escalada' and fecha between '2026-05-01' and '2026-05-31'""")
    assert round(escalada) == 43_432


def test_las_comprobaciones_dan_cero(base):
    assert [f for f in lanzar(base, "consultas/calidad.sql") if f[1]] == []


def test_la_carga_repetida_se_detecta(base):
    lanzar(base, "sql/romper.sql")
    lanzar(base, "sql/03_estrella.sql")
    fallos = [f[0] for f in lanzar(base, "consultas/calidad.sql") if f[1]]
    assert fallos == ["Meses y tiendas que no cuadran con contabilidad"]


def test_granada_solo_ve_granada(base):
    lanzar(base, "consultas/filas.sql")
    base.execute("alter table bi.hechos_ventas enable row level security; set local role granada")
    assert uno(base, "select count(distinct tienda_id) from bi.hechos_ventas") == 1
