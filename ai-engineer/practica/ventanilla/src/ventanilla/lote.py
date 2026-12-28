import asyncio
import random
from collections.abc import Awaitable, Callable, Sequence

import httpx2

from ventanilla.modelos import Etiqueta

REINTENTABLES = {408, 429, 500, 502, 503, 504, 529}


def espera(intento: int, cabecera: str | None = None) -> float:
    if cabecera is not None and cabecera.isdigit():
        return float(cabecera)
    return random.uniform(0, min(20.0, 0.5 * 2**intento))


async def pedir(
    cliente: httpx2.AsyncClient,
    texto: str,
    intentos: int = 4,
    dormir: Callable[[float], Awaitable[None]] = asyncio.sleep,
) -> Etiqueta:
    for intento in range(intentos):
        ultimo = intento == intentos - 1
        try:
            r = await cliente.post("/clasificar", json={"texto": texto})
        except httpx2.TransportError:
            if ultimo:
                raise
            await dormir(espera(intento))
            continue
        if r.status_code not in REINTENTABLES or ultimo:
            r.raise_for_status()
            return Etiqueta.model_validate_json(r.text)
        await dormir(espera(intento, r.headers.get("retry-after")))
    raise ValueError("intentos debe ser 1 o más")


async def clasificar_lote(
    cliente: httpx2.AsyncClient, textos: Sequence[str], a_la_vez: int = 5
) -> list[Etiqueta | Exception]:
    turnos = asyncio.Semaphore(a_la_vez)

    async def uno(texto: str) -> Etiqueta | Exception:
        async with turnos:
            try:
                return await pedir(cliente, texto)
            except (httpx2.HTTPError, ValueError) as error:
                return error

    async with asyncio.TaskGroup() as grupo:
        tareas = [grupo.create_task(uno(t)) for t in textos]
    return [t.result() for t in tareas]
