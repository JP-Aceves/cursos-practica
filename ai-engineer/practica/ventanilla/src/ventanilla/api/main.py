"""uv run fastapi dev src/ventanilla/api/main.py"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import anthropic
import openai
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from ventanilla.api import chat, informes
from ventanilla.api.ajustes import leer_ajustes_api
from ventanilla.api.almacen import Almacen
from ventanilla.api.errores import error_del_proveedor
from ventanilla.api.respaldo import ConRespaldo, Cortacircuitos, Opcion
from ventanilla.api.servicio import AsistenteClaude, AsistenteOpenAI
from ventanilla.api.trazado import encender
from ventanilla.buscador.base import Fragmento, conectar
from ventanilla.buscador.palabras import por_palabras


def buscar(pregunta: str) -> list[Fragmento]:
    with conectar() as con:
        return por_palabras(con, pregunta)


@asynccontextmanager
async def vida(app: FastAPI) -> AsyncIterator[None]:
    """Una vez al arrancar y una vez al apagar. El cliente guarda conexiones abiertas: se comparte."""
    ajustes = leer_ajustes_api()
    async with anthropic.AsyncAnthropic(api_key=ajustes.clave.get_secret_value(), base_url=ajustes.base_url,
                                        timeout=ajustes.limite_s, max_retries=1) as cliente:
        opciones = [Opcion("claude", AsistenteClaude(cliente, ajustes.modelo, buscar), Cortacircuitos())]
        segundo = None
        if ajustes.openai_clave:
            segundo = openai.AsyncOpenAI(api_key=ajustes.openai_clave.get_secret_value(), timeout=ajustes.limite_s,
                                         base_url=f"{ajustes.openai_url}/v1", max_retries=1)
            opciones.append(Opcion("openai", AsistenteOpenAI(segundo, ajustes.modelo_respaldo, buscar), Cortacircuitos()))
        app.state.asistente = ConRespaldo(opciones)
        app.state.almacen = Almacen()
        trazas = encender()
        yield
        if segundo:
            await segundo.close()
        if trazas:
            trazas.shutdown()      # manda lo que quede antes de apagar


app = FastAPI(title="Ventanilla", lifespan=vida)
app.add_middleware(CORSMiddleware, allow_origins=leer_ajustes_api().origenes, allow_methods=["GET", "POST"],
                   allow_headers=["Authorization", "Content-Type"])
app.add_exception_handler(anthropic.AnthropicError, error_del_proveedor)
app.include_router(chat.rutas)
app.include_router(informes.rutas)


@app.get("/salud")
async def salud() -> dict[str, str]:
    return {"estado": "bien"}
