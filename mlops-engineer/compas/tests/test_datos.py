import pandas as pd
import pandera.pandas as pa
import pytest

from compas import cambios, datos, deriva, esquema

LUNES = pd.Timestamp("2026-06-01")


def foto(**cambia) -> pd.DataFrame:
    fila = {
        "socio": 1,
        "semana": LUNES,
        "centro": 3,
        "edad": 40,
        "plan": "basica",
        "cuota": 24.0,
        "meses": 8.0,
        "visitas_4s": 6,
        "visitas_previas_4s": 7,
        "dias_sin_venir": 3,
        "pagos_fallidos": 0,
    }
    return pd.DataFrame([fila | cambia])


@pytest.mark.parametrize(
    "dia, esperado",
    [("2026-06-01", 1), ("2026-06-30", 1), ("2026-07-01", 0), ("2026-05-31", 0)],
)
def test_se_va_en_los_30_dias_siguientes(dia, esperado):
    bajas = pd.DataFrame({"socio": [1], "fecha_baja": pd.to_datetime([dia])})
    assert datos.etiquetar(foto(), bajas, "2026-08-01", 30).baja.item() == esperado


def test_lo_que_aun_no_se_sabe_no_entra():
    bajas = pd.DataFrame({"socio": [], "fecha_baja": pd.to_datetime([])}).astype(
        {"socio": "int64"}
    )
    assert datos.etiquetar(foto(), bajas, "2026-06-30", 30).empty


def test_el_entreno_se_sabia_antes_del_examen(tablas):
    entreno, prueba = tablas
    assert entreno.semana.max() + pd.Timedelta(days=30) <= prueba.semana.min()


@pytest.mark.parametrize(
    "mal",
    [
        {"edad": 5},
        {"plan": "premium"},
        {"visitas_4s": -1},
        {"centro": 15},
        {"cuota": None},
        {"extra": 1},
    ],
)
def test_el_esquema_rechaza(mal):
    with pytest.raises((pa.errors.SchemaError, pa.errors.SchemaErrors)):
        esquema.SOCIOS.validate(foto(**mal), lazy=True)


def test_la_app_nueva_pasa_el_esquema_y_no_pasa_los_saltos(mundo):
    fotos, _ = mundo
    septiembre, octubre = (fotos[fotos.semana == d] for d in ("2026-09-28", "2026-10-05"))
    esquema.SOCIOS.validate(octubre)
    avisados = {a.split(":")[0] for a in cambios.saltos(septiembre, octubre)}
    assert avisados == {f"centro {c}" for c in (2, 5, 6, 9, 11, 14)}


def test_agosto_no_es_un_salto(mundo):
    fotos, _ = mundo
    julio, agosto = (fotos[fotos.semana == d] for d in ("2026-07-27", "2026-08-03"))
    assert cambios.saltos(julio, agosto) == []


def test_la_deriva_ve_un_precio_nuevo_con_pocos_valores():
    junio = pd.Series([24.0, 39.0, 62.0] * 100)
    noviembre = junio.replace(39.0, 46.0)
    assert deriva.psi(junio, junio) == 0
    assert deriva.psi(junio, noviembre) > 1
