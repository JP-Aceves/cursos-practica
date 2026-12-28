"""Lo que hace Ventanilla, sin saber que hay un servidor web delante."""

from collections.abc import AsyncIterator, Callable
from typing import Literal, NamedTuple, Protocol

import anthropic
import openai
from anthropic.types import MessageParam
from fastapi.concurrency import run_in_threadpool
from opentelemetry import trace

from ventanilla.api.trazado import trazador
from ventanilla.buscador.base import Fragmento
from ventanilla.buscador.responder import como_documento
from ventanilla.coste import coste
from ventanilla.prompts.respuesta import INSTRUCCIONES, SIN_RESPUESTA

Buscar = Callable[[str], list[Fragmento]]
Apuntar = Callable[[float], None]
PRECIO_RESPALDO = 0.10, 0.50        # gpt-6-luna, USD por millón de tokens de entrada y de salida, 22 dic 2026


class Trozo(NamedTuple):
    tipo: Literal["texto", "cita", "fin"]
    dato: str


class Asistente(Protocol):
    def responder(self, pregunta: str, apuntar: Apuntar) -> AsyncIterator[Trozo]: ...


class AsistenteClaude:
    def __init__(self, cliente: anthropic.AsyncAnthropic, modelo: str, buscar: Buscar) -> None:
        self.cliente, self.modelo, self.buscar = cliente, modelo, buscar

    async def responder(self, pregunta: str, apuntar: Apuntar) -> AsyncIterator[Trozo]:
        with trazador.start_as_current_span("buscar") as tramo:
            # La búsqueda usa un cliente síncrono: va a un hilo para no parar a los demás.
            fragmentos = await run_in_threadpool(self.buscar, pregunta)
            tramo.set_attribute("ventanilla.fragmentos", [f.id for f in fragmentos])
        if not fragmentos:
            yield Trozo("texto", SIN_RESPUESTA)
            yield Trozo("fin", "end_turn")
            return
        mensaje: MessageParam = {"role": "user", "content": [*(como_documento(f) for f in fragmentos),
                                                             {"type": "text", "text": pregunta}]}
        uso, letras = None, 0
        try:
            async with self.cliente.messages.stream(model=self.modelo, max_tokens=1024, system=INSTRUCCIONES,
                                                    messages=[mensaje]) as directo:
                async for e in directo:
                    if e.type == "message_start":
                        uso = e.message.usage
                    elif e.type == "text":
                        letras += len(e.text)
                        yield Trozo("texto", e.text)
                    elif e.type == "citation" and e.citation.type == "char_location":
                        yield Trozo("cita", fragmentos[e.citation.document_index].id)
                m = await directo.get_final_message()
                uso, letras = m.usage, 0
            yield Trozo("fin", m.stop_reason or "sin terminar")
        finally:
            # Un corte también se paga. La salida que no llegó a contarse se calcula por letras.
            if uso:
                dolares = coste(self.modelo, uso.model_copy(update={"output_tokens": uso.output_tokens + letras // 3}))
                apuntar(dolares)
                trace.get_current_span().set_attribute("ventanilla.dolares", dolares)


class AsistenteOpenAI:
    """El segundo proveedor. No tiene citas propias: se le pide el identificador y se comprueba que lo ha leído."""

    def __init__(self, cliente: openai.AsyncOpenAI, modelo: str, buscar: Buscar) -> None:
        self.cliente, self.modelo, self.buscar = cliente, modelo, buscar

    async def responder(self, pregunta: str, apuntar: Apuntar) -> AsyncIterator[Trozo]:
        fragmentos = await run_in_threadpool(self.buscar, pregunta)
        documentos = "\n\n".join(f"[{f.id}] {f.texto}" for f in fragmentos)
        texto = ""
        async with self.cliente.responses.stream(
                model=self.modelo, instructions=f"{INSTRUCCIONES}\nTermina con el identificador entre corchetes.",
                input=f"<documentos>\n{documentos}\n</documentos>\n\n{pregunta}") as directo:
            async for e in directo:
                if e.type == "response.output_text.delta":
                    texto += e.delta
                    yield Trozo("texto", e.delta)
            r = await directo.get_final_response()
        if r.usage:
            entrada, salida = PRECIO_RESPALDO
            apuntar((r.usage.input_tokens * entrada + r.usage.output_tokens * salida) / 1_000_000)
        for f in fragmentos:
            if f"[{f.id}]" in texto:
                yield Trozo("cita", f.id)
        yield Trozo("fin", "end_turn" if r.status == "completed" else str(r.status))
