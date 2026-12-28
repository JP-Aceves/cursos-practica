"""Lo que le pasa al proveedor, contado a quien pregunta sin detalles de dentro."""

import logging

import anthropic
from fastapi import Request
from fastapi.responses import JSONResponse

registro = logging.getLogger(__name__)

OCUPADO = "Ahora mismo no puedo contestar. Prueba dentro de un momento."
NUESTRO = "Algo ha fallado por nuestra parte. Ya lo estamos mirando."


def traducir(e: anthropic.AnthropicError) -> tuple[int, str]:
    """429, saturación, cortes y esperas son pasajeros: 503. Lo demás es un fallo nuestro: 500."""
    if isinstance(e, anthropic.APIConnectionError):
        return 503, OCUPADO
    if isinstance(e, anthropic.APIStatusError) and (e.status_code == 429 or e.status_code >= 500):
        return 503, OCUPADO
    return 500, NUESTRO


async def error_del_proveedor(_: Request, e: Exception) -> JSONResponse:
    assert isinstance(e, anthropic.AnthropicError)
    codigo, texto = traducir(e)
    registro.error("proveedor: %s, petición %s", type(e).__name__, getattr(e, "request_id", None))
    return JSONResponse({"detail": texto}, codigo, headers={"Retry-After": "10"} if codigo == 503 else None)
