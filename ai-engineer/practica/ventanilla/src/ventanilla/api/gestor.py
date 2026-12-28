"""Hablar con el programa de otro: páginas, límites y no crear dos veces lo mismo."""

import asyncio
from collections.abc import AsyncIterator
from typing import Any

import httpx2


class GestorCaido(Exception):
    """El otro programa no contesta o no deja pasar más peticiones."""


class Gestor:
    def __init__(self, http: httpx2.AsyncClient, intentos: int = 3, espera_maxima: float = 30.0) -> None:
        self.http, self.intentos, self.espera_maxima = http, intentos, espera_maxima

    async def pedir(self, metodo: str, ruta: str, **extra: Any) -> dict[str, Any]:
        for intento in range(1, self.intentos + 1):
            r = await self.http.request(metodo, ruta, **extra)
            if r.status_code != 429 and r.status_code < 500:
                r.raise_for_status()
                datos: dict[str, Any] = r.json()
                return datos
            if intento < self.intentos:
                pedida = r.headers.get("retry-after", "")
                await asyncio.sleep(min(float(pedida) if pedida.isdigit() else 2.0**intento, self.espera_maxima))
        raise GestorCaido(f"{ruta} respondió {r.status_code} {self.intentos} veces")

    async def expedientes(self, estudiante: str) -> AsyncIterator[dict[str, Any]]:
        """Las páginas se piden una a una, hasta que no haya siguiente."""
        siguiente: str | None = ""
        while siguiente is not None:
            pagina = await self.pedir("GET", "/expedientes", params={"estudiante": estudiante, "desde": siguiente})
            for expediente in pagina["datos"]:
                yield expediente
            siguiente = pagina.get("siguiente")

    async def anotar(self, expediente: str, nota: str, clave: str) -> dict[str, Any]:
        """La clave es la misma en todos los reintentos: el otro lado sabe que es la misma petición."""
        return await self.pedir("POST", f"/expedientes/{expediente}/notas", json={"nota": nota},
                                headers={"Idempotency-Key": clave})
