import json

import httpx2
import pytest

from ventanilla.api.gestor import Gestor, GestorCaido


async def test_recorre_las_paginas() -> None:
    def otro(r: httpx2.Request) -> httpx2.Response:
        desde = r.url.params["desde"]
        return httpx2.Response(200, json={"datos": [{"id": desde or "1"}], "siguiente": None if desde else "2"})

    async with httpx2.AsyncClient(transport=httpx2.MockTransport(otro), base_url="http://gestor") as http:
        assert [e["id"] async for e in Gestor(http).expedientes("EST-1")] == ["1", "2"]


async def test_reintenta_con_la_misma_clave() -> None:
    vistas: list[str] = []

    def otro(r: httpx2.Request) -> httpx2.Response:
        vistas.append(r.headers["idempotency-key"])
        if len(vistas) == 1:
            return httpx2.Response(429, headers={"retry-after": "0"})
        return httpx2.Response(201, json=json.loads(r.content))

    async with httpx2.AsyncClient(transport=httpx2.MockTransport(otro), base_url="http://gestor") as http:
        assert await Gestor(http).anotar("E1", "Llamar", "aviso-7") == {"nota": "Llamar"}
    assert vistas == ["aviso-7", "aviso-7"]


async def test_se_rinde() -> None:
    caido = httpx2.MockTransport(lambda _: httpx2.Response(503, headers={"retry-after": "0"}))
    async with httpx2.AsyncClient(transport=caido, base_url="http://gestor") as http:
        with pytest.raises(GestorCaido, match="503 3 veces"):
            await Gestor(http).anotar("E1", "Llamar", "aviso-7")
