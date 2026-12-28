import json

import pytest
import requests

from ingesta import api, ficheros


def respuesta(estado, cuerpo=None, cabeceras=None):
    r = requests.Response()
    r.status_code = estado
    r._content = json.dumps(cuerpo or {}).encode()
    r.headers.update(cabeceras or {})
    return r


class SesionGrabada:
    """Devuelve las respuestas grabadas, en orden, sin salir a internet."""

    def __init__(self, *respuestas):
        self.respuestas = list(respuestas)
        self.peticiones = []

    def get(self, url, params=None, timeout=None):
        self.peticiones.append(params)
        siguiente = self.respuestas.pop(0)
        if isinstance(siguiente, Exception):
            raise siguiente
        return siguiente


def test_paginas_para_en_la_pagina_vacia_aunque_total_pages_mienta():
    pagina1 = respuesta(200, {"items": [{"id": 1}, {"id": 2}], "total_pages": 1})
    pagina2 = respuesta(200, {"items": [{"id": 3}], "total_pages": 1})
    vacia = respuesta(200, {"items": [], "total_pages": 1})
    sesion = SesionGrabada(pagina1, pagina2, vacia)
    assert [f["id"] for f in api.paginas(sesion, "pedidos", "a", "b")] == [1, 2, 3]


def test_pedir_espera_el_retry_after_del_429(monkeypatch):
    esperas = []
    monkeypatch.setattr(api.time, "sleep", esperas.append)
    sesion = SesionGrabada(respuesta(429, cabeceras={"Retry-After": "1"}), respuesta(200, {"ok": True}))
    assert api.pedir(sesion, "http://x", {}) == {"ok": True}
    assert esperas == [1]


def test_pedir_reintenta_un_timeout(monkeypatch):
    monkeypatch.setattr(api.time, "sleep", lambda s: None)
    sesion = SesionGrabada(requests.ReadTimeout(), respuesta(200, {"ok": True}))
    assert api.pedir(sesion, "http://x", {}) == {"ok": True}


def test_pedir_no_reintenta_un_401():
    sesion = SesionGrabada(respuesta(401), respuesta(200))
    with pytest.raises(requests.HTTPError):
        api.pedir(sesion, "http://x", {})
    assert len(sesion.peticiones) == 1


def test_a_centimos_no_usa_float():
    assert ficheros.a_centimos("17.99") == 1799
    with pytest.raises(ValueError):
        ficheros.a_centimos("55,99")


def test_leer_lineas_aparta_las_malas_y_quita_repetidas(tmp_path):
    csv = tmp_path / "lineas_pedido.csv"
    csv.write_text(
        "pedido_id,linea,producto_id,cantidad,precio_unitario,descuento\n"
        "1,1,10,2,12.50,0.00\n"
        "1,1,10,2,12.50,0.00\n"
        "1,2,11,dos,3.00,0.00\n"
        "2,1,12,1,-4.00,0.00\n",
        encoding="utf-8")
    buenas, malas = ficheros.leer_lineas(csv)
    assert len(buenas) == 1 and buenas[0]["precio_unitario_centimos"] == 1250
    assert len(malas) == 2
