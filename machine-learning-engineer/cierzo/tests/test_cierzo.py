"""Lo que no puede romperse: los datos, el modelo mínimo, la red, el detector y el servicio."""
import sys
from pathlib import Path

import numpy as np
import pytest
import torch
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))
from atencion import atencion
from bajar import comprobar
from base import NUMEROS, envios, mensajes
from detectar import iou, leer, objetivos
from publicar import entrenar
from red import CENTROS, Red
from trocear import aprender, trocear

BUENO = {"centro": "Madrid", "km": 310, "kilos": 4.2, "hora": 18.5, "lluvia_mm": 6, "carga": 0.81}


def test_datos_con_sentido():
    entreno, val, nov = envios()
    assert entreno.fecha.max() < val.fecha.min() < nov.fecha.min()
    assert set(entreno.centro) == set(CENTROS)
    assert entreno[NUMEROS].notna().all().all() and (entreno.km > 0).all()


def test_ningun_mensaje_de_prueba_esta_en_el_entreno():
    assert not {m["texto"] for m in mensajes("entreno")} & {m["texto"] for m in mensajes("prueba")}


def test_la_derivada_es_la_derivada():
    azar = np.random.default_rng(0)
    X, y = azar.normal(size=(50, 3)), azar.integers(0, 2, 50)
    formula, a_mano = comprobar(X, y, np.array([0.3, -0.2, 0.1]), 0.1)
    assert formula == pytest.approx(a_mano, abs=1e-7)


def test_la_red_aprende_un_lote_de_memoria():
    torch.manual_seed(0)
    x, y, modelo = torch.randn(16, 10), torch.randint(0, 2, (16,)).float(), Red()
    opt = torch.optim.AdamW(modelo.parameters(), lr=1e-2)
    for _ in range(300):
        opt.zero_grad()
        error = torch.nn.functional.binary_cross_entropy_with_logits(modelo(x), y)
        error.backward()
        opt.step()
    assert error.item() < 0.01


def test_no_se_mira_el_futuro():
    x, tapar = torch.randn(1, 6, 8), torch.triu(torch.ones(6, 6, dtype=torch.bool), 1)
    antes = atencion(x, x, x, tapar)[0]
    x2 = x.clone()
    x2[0, 5] += 10
    assert torch.allclose(antes[0, :5], atencion(x2, x2, x2, tapar)[0][0, :5])


def test_trocear_no_pierde_letras():
    uniones = aprender(["el paquete no llega", "mi paquete llega roto"], 20)
    assert "".join(trocear("paquetería", uniones)) == "paquetería_"


def test_el_detector_lee_lo_que_se_le_escribe():
    r = torch.tensor([[40.0, 30, 110, 95], [180, 60, 250, 140]])
    hay, medidas = objetivos(r, 12, 20)
    leidas, _ = leer(hay * 20 - 10, medidas)
    assert iou(leidas, r).max(1).values.min() > 0.99


def test_el_modelo_llega_al_minimo():
    entreno, val, _ = envios()
    assert entrenar("arboles", entreno, val)[1]["ap"] > 0.39


@pytest.fixture(scope="module")
def servicio():
    if not Path("modelos/produccion/cajas.onnx").exists():
        pytest.skip("falta exportar el modelo de fotos")
    from api import app
    with TestClient(app) as c:
        yield c


def test_servicio_contesta(servicio):
    r = servicio.post("/envios/riesgo", json=BUENO)
    assert r.status_code == 200 and 0 <= r.json()["prob_tarde"] <= 1


@pytest.mark.parametrize("cambio", [{"km": -3}, {"centro": "París"}, {"hora": "tarde"}])
def test_servicio_rechaza(servicio, cambio):
    assert servicio.post("/envios/riesgo", json=BUENO | cambio).status_code == 422


def test_foto_que_no_es_foto(servicio):
    assert servicio.post("/fotos/estado", content=b"hola").status_code == 415
