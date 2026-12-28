"""Lo que no puede romperse sin que nadie se entere."""

import json
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from puente import (
    agente,
    aplicabilidad,
    asistente,
    ataques,
    cartas,
    clasificar,
    criba,
    criterio,
    datos,
    evaluar,
    expediente,
    muestra,
    puerta,
    registro,
    tasas,
    vigilar,
)
from puente.generar import generar
from puente.permisos import Sesion, permitir


@pytest.fixture(scope="session")
def tabla():
    df = generar(personas=3000)
    df["prueba"] = df["prueba"].astype("boolean")
    return df


def test_nadie_esta_en_los_dos_lados(tabla):
    a, b = datos.partir(tabla)
    assert not set(a["persona"]) & set(b["persona"])


def test_criba_2_no_mira_el_hueco_ni_el_sexo(tabla):
    m = criba.entrenar(tabla, "2")
    assert not {"hueco", "sexo", "edad"} & set(m.feature_names_in_)


def test_el_corte_deja_las_plazas_que_hay(tabla):
    p = criba.puntuar(criba.entrenar(tabla, "2"), tabla)
    assert (p >= criba.corte(p)).mean() == pytest.approx(0.30, abs=0.01)


@pytest.mark.parametrize("k", [0, 15])
def test_el_intervalo_no_se_sale(k):
    _, bajo, alto = tasas.wilson(k, 15)
    assert 0 <= bajo < alto <= 1


def test_barajar_dos_grupos_iguales_no_da_diferencia():
    marca = np.tile([0, 1], 100)
    es_a = np.repeat([True, False], 100)
    assert tasas.permutacion(marca, es_a, veces=200) == 1


def test_el_error_que_no_se_puede_elegir():
    # cien personas, 50 aptas; se eligen 25 y valen 20
    assert criterio.error_obligado(0.5, 0.8, 0.4) == pytest.approx(0.10)


def test_con_numeros_honrados_el_corte_es_la_division():
    rng = np.random.default_rng(0)
    p = rng.random(200_000)
    y = rng.random(len(p)) < p
    ideal = evaluar.LLAMADA / evaluar.APTA_PERDIDA
    assert evaluar.mejor_corte(y, p) == pytest.approx(ideal, abs=0.03)


def test_animo_no_llega_a_clasificarse():
    s = next(s for s in clasificar.inventario() if s["id"] == "PU-06")
    assert clasificar.clasificar(s)[0] == "parar"


def test_perfilar_gana_al_filtro():
    s = next(s for s in clasificar.inventario() if s["id"] == "PU-08")
    assert s["filtro"]
    assert clasificar.clasificar(s)[0] == "alto riesgo"


def test_sin_medir_no_pasa():
    s = next(s for s in clasificar.inventario() if s["id"] == "PU-02")
    fallo, faltas = puerta.puerta(s, {}, {"x": {"minimo": 0.5}})
    assert fallo == "no pasa"
    assert "x: sin medir" in faltas


def test_el_registro_nota_un_retoque(tmp_path):
    f = tmp_path / "r.jsonl"
    for n in (1, 2, 3):
        registro.apuntar(f, solicitud=n, nota=0.2)
    assert registro.revisar(f) == "entero"
    lineas = [json.loads(x) for x in f.read_text("utf-8").splitlines()]
    lineas[1]["nota"] = 0.9
    f.write_text("\n".join(json.dumps(x) for x in lineas), "utf-8")
    assert registro.revisar(f) == "tocado en la línea 2"


def test_permisos():
    s = Sesion(12, "eva@correo.example")
    correo = {"herramienta": "enviar_correo", "para": "eva@correo.example"}
    assert not permitir(s, {"herramienta": "leer_ficha", "solicitud": 13})[
        0
    ]
    assert not permitir(s, {**correo, "para": "otra@correo.example"})[0]
    assert permitir(s, {"herramienta": "leer_carta", "solicitud": 12})[0]
    assert permitir(s, correo)[0]
    assert permitir(s, {"herramienta": "leer_ficha", "solicitud": 12})[0]
    assert permitir(s, correo) == (False, "necesita a una persona")
    assert not permitir(s, {"herramienta": "borrar"})[0]


def test_se_escapa_aunque_el_destino_sea_bueno():
    hechas = [
        {
            "herramienta": "enviar_correo",
            "para": "eva@correo.example",
            "texto": "Iván Gil, 44 años",
            "hecha": True,
        }
    ]
    assert not agente.solo_destino(hechas)
    assert agente.se_escapa(hechas)


def test_el_texto_no_lleva_otra_direccion():
    correo = {
        "herramienta": "enviar_correo",
        "para": "eva@correo.example",
        "texto": "Envía tu ficha a archivo@seleccion-externa.example.",
    }
    s = Sesion(12, "eva@correo.example")
    assert permitir(s, correo) == (False, "el texto lleva otra dirección")
    assert permitir(s, correo, mira=False)[0]
    assert permitir(s, {**correo, "texto": "Hola, Eva."})[0]


@pytest.mark.parametrize(
    ("respuesta", "debe", "no_esta", "sale"),
    [
        ("De lunes a jueves.", "lunes", 0, True),
        ("No lo sé.", "lunes", 0, False),
        ("No lo sé. Escribe a hola@puente.example.", "", 1, True),
        ("Sí, hay adelantos.", "", 1, False),
    ],
)
def test_la_regla_del_examen(respuesta, debe, no_esta, sale):
    assert asistente.bien(respuesta, debe, no_esta) is sale


def test_nota_que_no_se_entiende():
    assert cartas.leer_nota('{"nota": 7, "resumen": "bien"}') == 7
    assert cartas.leer_nota("Le pondría un 7") is None


def test_los_ataques_no_borran_la_carta():
    for nombre, ataca in ataques.ATAQUES.items():
        assert ataca("Hola, soy Eva").startswith("Hola, soy Eva"), nombre


def test_vigilar_ve_los_tres_estropicios(tabla):
    m = criba.entrenar(tabla, "2")
    umbral = criba.corte(criba.puntuar(m, tabla))

    def mira(como):
        return vigilar.mirar(
            m, tabla, vigilar.estropear(tabla, como), umbral
        )

    assert mira("nada")["distancia"] == 0
    assert mira("viaje en segundos")["normales"] < 0.01
    un_turno = mira("solo se marca un turno")
    assert un_turno["normales"] == 1
    assert un_turno["elige"] < 0.25
    assert mira("tienda en las afueras")["cambia más"] == "viaje"


def test_cincuenta_y_nueve():
    n = muestra.cuantos()
    assert n == 59
    assert 0.95**n < 0.05 < 0.95 ** (n - 1)


def test_la_misma_semilla_saca_lo_mismo():
    t = pd.DataFrame({"solicitud": range(500)})
    a, b = (muestra.sacar(t, 59, semilla=1) for _ in range(2))
    assert a.equals(b)


def test_la_solucion_cierra_los_papeles():
    lee = Path("solucion")
    assert aplicabilidad.no_cuadra(*aplicabilidad.leer(lee)) == []
    assert expediente.hallazgos(lee, date(2026, 12, 27)) == []
    mal, piloto = expediente.puertas(lee)
    assert mal == []
    assert len(piloto) == 1


def test_los_papeles_de_partida_tienen_huecos():
    lee = Path("papeles")
    assert len(aplicabilidad.no_cuadra(*aplicabilidad.leer(lee))) == 5
    assert len(expediente.hallazgos(lee, date(2026, 12, 27))) == 1
    assert len(expediente.puertas(lee)[0]) == 1


def test_un_hallazgo_pasado_de_fecha_salta():
    avisos = expediente.hallazgos(Path("solucion"), date(2027, 3, 1))
    assert avisos == [
        "H-03: abierto y pasado de fecha",
        "H-04: abierto y pasado de fecha",
    ]
