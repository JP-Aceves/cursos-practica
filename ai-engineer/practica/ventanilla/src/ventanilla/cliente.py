"""La misma pregunta a dos proveedores, con una respuesta común."""

import anthropic
import openai
from pydantic import BaseModel


class Respuesta(BaseModel):
    texto: str
    completa: bool
    motivo: str
    entrada: int
    salida: int
    peticion: str | None


def preguntar_claude(cliente: anthropic.Anthropic, modelo: str, sistema: str, pregunta: str,
                     tope: int = 1024) -> Respuesta:
    m = cliente.messages.create(
        model=modelo, max_tokens=tope, system=sistema,
        messages=[{"role": "user", "content": pregunta}],
    )
    return Respuesta(
        texto="".join(b.text for b in m.content if b.type == "text"),
        completa=m.stop_reason == "end_turn",
        motivo=m.stop_reason or "sin terminar",
        entrada=m.usage.input_tokens, salida=m.usage.output_tokens,
        peticion=m._request_id,
    )


def preguntar_openai(cliente: openai.OpenAI, modelo: str, sistema: str, pregunta: str,
                     tope: int = 1024) -> Respuesta:
    r = cliente.responses.create(
        model=modelo, max_output_tokens=tope, instructions=sistema, input=pregunta,
    )
    detalle = r.incomplete_details.reason if r.incomplete_details else None
    return Respuesta(
        texto=r.output_text,
        completa=r.status == "completed",
        motivo=detalle or r.status or "sin terminar",
        entrada=r.usage.input_tokens if r.usage else 0,
        salida=r.usage.output_tokens if r.usage else 0,
        peticion=r._request_id,
    )
