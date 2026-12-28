import asyncio

import httpx2
import pytest

from ventanilla.lote import clasificar_lote, pedir
from ventanilla.modelos import Etiqueta

BUENA = {"tema": "becas", "urgente": False, "seguridad": 0.9}


def cliente_con(responder: object) -> httpx2.AsyncClient:
    return httpx2.AsyncClient(
        base_url="http://prueba", transport=httpx2.MockTransport(responder)  # type: ignore[arg-type]
    )


async def test_repite_un_429_y_respeta_retry_after() -> None:
    codigos = [429, 429, 200]
    esperas: list[float] = []

    def responder(peticion: httpx2.Request) -> httpx2.Response:
        codigo = codigos.pop(0)
        return httpx2.Response(codigo, json=BUENA, headers={"retry-after": "3"})

    async def dormir(segundos: float) -> None:
        esperas.append(segundos)

    async with cliente_con(responder) as c:
        assert (await pedir(c, "x", dormir=dormir)).tema == "becas"
    assert esperas == [3.0, 3.0]


async def test_no_repite_un_401() -> None:
    llamadas = 0

    def responder(peticion: httpx2.Request) -> httpx2.Response:
        nonlocal llamadas
        llamadas += 1
        return httpx2.Response(401)

    async with cliente_con(responder) as c:
        with pytest.raises(httpx2.HTTPStatusError):
            await pedir(c, "x")
    assert llamadas == 1


async def test_nunca_pasa_del_tope_y_no_pierde_el_lote() -> None:
    dentro = maximo = 0

    async def responder(peticion: httpx2.Request) -> httpx2.Response:
        nonlocal dentro, maximo
        dentro += 1
        maximo = max(maximo, dentro)
        await asyncio.sleep(0.01)
        dentro -= 1
        malo = b"rompe" in peticion.content
        return httpx2.Response(200, json={"tema": "nada"} if malo else BUENA)

    async with cliente_con(responder) as c:
        salida = await clasificar_lote(c, ["a"] * 10 + ["rompe"] + ["b"] * 9, a_la_vez=4)
    assert maximo == 4
    assert len(salida) == 20
    assert isinstance(salida[10], ValueError)
    assert sum(isinstance(s, Etiqueta) for s in salida) == 19
