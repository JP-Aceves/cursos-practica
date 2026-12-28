"""Lo que no puede romperse sin que nos enteremos."""
import numpy as np
import pandas as pd
import pytest

from decidir import beneficio, calibracion
from disenar import grupo
from entrenar import X
from grupos import agrupar, compras
from logistica import modelo
from prever import columnas
from series import leer, semana_pasada
from tabla import separar, tabla


@pytest.fixture(scope="module")
def datos():
    return separar(tabla())


def test_una_fila_por_cliente(datos):
    d = pd.concat(datos)
    assert d.index.is_unique and len(d) == 6000


def test_nadie_esta_en_las_dos_partes(datos):
    antes, despues = datos
    assert not set(antes.index) & set(despues.index)
    assert antes["alta"].max() < despues["alta"].min()


def test_no_entra_nada_del_futuro():
    assert not {"entregas", "cupon_retencion", "baja"} & set(X)


def test_el_reparto_es_fijo_y_justo():
    g = [grupo(i) for i in range(20000)]
    assert g == [grupo(i) for i in range(20000)]
    assert .49 < g.count("B") / len(g) < .51


def test_aguanta_una_ciudad_nueva_y_un_hueco(datos):
    antes, despues = datos
    m = modelo().fit(antes[X], antes["baja"])
    raro = despues[X].head(3).assign(ciudad="Sevilla", retraso=np.nan)
    p = m.predict_proba(raro)[:, 1]
    assert ((p > 0) & (p < 1)).all()


def test_mas_incidencias_mas_riesgo(datos):
    antes, despues = datos
    m = modelo().fit(antes[X], antes["baja"])
    uno = despues[X].head(1)
    assert m.predict_proba(uno.assign(incidencias=4))[0, 1] > m.predict_proba(uno.assign(incidencias=0))[0, 1]


def test_esta_calibrado(datos):
    antes, despues = datos
    p = modelo().fit(antes[X], antes["baja"]).predict_proba(despues[X])[:, 1]
    t = calibracion(despues["baja"], p)
    assert (t["dice"] - t["pasa"]).abs().max() < .05


def test_sin_llamadas_no_hay_beneficio(datos):
    _, despues = datos
    assert beneficio(despues["baja"], np.zeros(len(despues)), 1.1) == (0, 0)


def test_la_prevision_no_mira_los_ultimos_13_dias():
    s = leer()
    tocada = s.copy()
    tocada.iloc[-14:-1] = 9999
    pd.testing.assert_series_equal(columnas(s).iloc[-1], columnas(tocada).iloc[-1])


def test_la_semana_pasada_se_repite():
    p = semana_pasada(leer(), 14)
    assert (p[:7] == p[7:]).all()


def test_ningun_grupo_vacio():
    grupos, _, _ = agrupar(compras(), 4)
    assert len(set(grupos)) == 4
