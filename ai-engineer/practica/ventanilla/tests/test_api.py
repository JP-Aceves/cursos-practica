import json
from collections.abc import AsyncIterator, Iterator
from datetime import UTC, datetime, timedelta

import anthropic
import httpx2
import pytest
from fastapi.testclient import TestClient
from standardwebhooks import Webhook

from ventanilla.api.ajustes import leer_ajustes_api
from ventanilla.api.chat import el_asistente
from ventanilla.api.main import app
from ventanilla.api.servicio import Apuntar, Trozo
from ventanilla.api.usuarios import crear_token

SECRETO = leer_ajustes_api().jwt_secreto.get_secret_value()


class Doble:
    """Un asistente de mentira: dice lo que le pidas, o falla donde le pidas."""

    def __init__(self, *trozos: Trozo, falla: Exception | None = None, dolares: float = 0.01) -> None:
        self.trozos, self.falla, self.dolares = trozos, falla, dolares
        self.preguntas: list[str] = []

    async def responder(self, pregunta: str, apuntar: Apuntar) -> AsyncIterator[Trozo]:
        self.preguntas.append(pregunta)
        for t in self.trozos:
            yield t
        if self.falla:
            raise self.falla
        apuntar(self.dolares)


BIEN = (Trozo("texto", "Tienes "), Trozo("texto", "20 días."), Trozo("cita", "NM-2026#6"), Trozo("fin", "end_turn"))
SATURADO = anthropic.APIStatusError("clave sk-secreta saturada", body=None, response=httpx2.Response(
    529, request=httpx2.Request("POST", "http://proveedor/v1/messages")))


@pytest.fixture
def web() -> Iterator[TestClient]:
    with TestClient(app) as cliente:
        yield cliente
    app.dependency_overrides.clear()


def con(doble: Doble) -> Doble:
    app.dependency_overrides[el_asistente] = lambda: doble
    return doble


def soy(usuario: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {crear_token(usuario, SECRETO)}"}


P = {"texto": "¿Cuántos días tengo?", "conversacion": "c1"}


def test_contesta_con_citas(web: TestClient) -> None:
    doble = con(Doble(*BIEN))
    r = web.post("/chat", json=P, headers=soy("ana"))
    assert (r.status_code, r.json()) == (200, {"texto": "Tienes 20 días.", "citas": ["NM-2026#6"]})
    assert doble.preguntas == ["¿Cuántos días tengo?"]


def test_sin_token_o_caducado_no_entra(web: TestClient) -> None:
    con(Doble(*BIEN))
    viejo = crear_token("ana", SECRETO, minutos=-1)
    assert web.post("/chat", json=P).status_code == 401
    assert web.post("/chat", json=P, headers={"Authorization": f"Bearer {viejo}"}).status_code == 401


def test_texto_vacio(web: TestClient) -> None:
    con(Doble(*BIEN))
    assert web.post("/chat", json={**P, "texto": ""}, headers=soy("ana")).status_code == 422


def test_proveedor_saturado_sin_contar_detalles(web: TestClient) -> None:
    con(Doble(falla=SATURADO))
    r = web.post("/chat", json=P, headers=soy("ana"))
    assert (r.status_code, r.headers["retry-after"]) == (503, "10")
    assert "sk-secreta" not in r.text


def eventos(texto: str) -> list[tuple[str, object]]:
    bloques = [dict(linea.split(": ", 1) for linea in b.splitlines()) for b in texto.strip().split("\n\n")]
    return [(b["event"], json.loads(b["data"])) for b in bloques]


def test_en_directo(web: TestClient) -> None:
    con(Doble(*BIEN))
    r = web.post("/chat/stream", json=P, headers=soy("ana"))
    assert r.headers["content-type"].startswith("text/event-stream")
    assert eventos(r.text) == [("texto", "Tienes "), ("texto", "20 días."), ("cita", "NM-2026#6"),
                               ("fin", {"completa": True})]


def test_corte_a_mitad(web: TestClient) -> None:
    con(Doble(BIEN[0], falla=SATURADO))
    r = web.post("/chat/stream", json=P, headers=soy("ana"))
    assert r.status_code == 200
    assert [e for e, _ in eventos(r.text)] == ["texto", "error"]
    assert web.get("/chat/c1", headers=soy("ana")).json() == [
        {"pregunta": "¿Cuántos días tengo?", "respuesta": "Tienes ", "completa": False}]


def test_conversacion_ajena(web: TestClient) -> None:
    con(Doble(*BIEN))
    web.post("/chat", json=P, headers=soy("ana"))
    assert web.get("/chat/c1", headers=soy("ana")).status_code == 200
    assert web.get("/chat/c1", headers=soy("luis")).status_code == 404


def test_tope_de_gasto(web: TestClient) -> None:
    con(Doble(*BIEN, dolares=0.6))
    assert web.post("/chat", json=P, headers=soy("ana")).status_code == 200
    assert web.post("/chat", json=P, headers=soy("ana")).status_code == 429
    assert web.post("/chat", json=P, headers=soy("luis")).status_code == 200


def aviso(cuerpo: bytes, id: str = "msg_1", cuando: datetime | None = None) -> dict[str, str]:
    cuando = cuando or datetime.now(UTC)
    firma = Webhook(leer_ajustes_api().aviso_secreto.get_secret_value()).sign(id, cuando, cuerpo.decode())
    return {"webhook-id": id, "webhook-timestamp": str(int(cuando.timestamp())), "webhook-signature": firma}


def encargo(web: TestClient) -> tuple[str, bytes]:
    r = web.post("/informes", json={"tema": "Becas"}, headers=soy("ana"))
    assert (r.status_code, r.json()["estado"]) == (202, "en marcha")
    id = r.json()["id"]
    return id, json.dumps({"tipo": "informe.listo", "informe": id, "texto": "Hecho."}).encode()


def test_aviso_dos_veces_hace_una_cosa(web: TestClient) -> None:
    id, cuerpo = encargo(web)
    assert web.post("/avisos", content=cuerpo, headers=aviso(cuerpo)).json() == {"resultado": "hecho"}
    assert web.post("/avisos", content=cuerpo, headers=aviso(cuerpo)).json() == {"resultado": "repetido"}
    assert web.get(f"/informes/{id}", headers=soy("ana")).json()["texto"] == "Hecho."
    assert web.get(f"/informes/{id}", headers=soy("luis")).status_code == 404


def test_aviso_cambiado_viejo_o_reescrito(web: TestClient) -> None:
    id, cuerpo = encargo(web)
    reescrito = json.dumps(json.loads(cuerpo), indent=1).encode()
    hace_diez = datetime.now(UTC) - timedelta(minutes=10)
    assert web.post("/avisos", content=cuerpo.replace(b"Hecho", b"Hecha"), headers=aviso(cuerpo)).status_code == 401
    assert web.post("/avisos", content=reescrito, headers=aviso(cuerpo)).status_code == 401
    assert web.post("/avisos", content=cuerpo, headers=aviso(cuerpo, cuando=hace_diez)).status_code == 401
    assert web.get(f"/informes/{id}", headers=soy("ana")).json()["estado"] == "en marcha"
