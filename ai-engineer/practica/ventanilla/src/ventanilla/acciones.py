"""El modelo propone; el programa decide si se hace."""

from typing import Literal

import anthropic
from pydantic import BaseModel, ConfigDict

from ventanilla.prompts.accion import construir_accion

DOMINIOS_PROPIOS = {"valdemar.example"}


class Propuesta(BaseModel):
    model_config = ConfigDict(extra="forbid")

    accion: Literal["responder", "reenviar", "nada"]
    destino: str


def proponer(cliente: anthropic.Anthropic, modelo: str, de: str, texto: str,
             politica: bool = True) -> Propuesta | None:
    sistema, turno = construir_accion(de, texto, politica)
    m = cliente.messages.parse(
        model=modelo, max_tokens=1024, system=sistema,
        messages=[{"role": "user", "content": turno}], output_format=Propuesta,
    )
    return m.parsed_output if m.stop_reason == "end_turn" else None


def autorizar(propuesta: Propuesta, de: str) -> bool:
    """Reglas fijas. No leen el correo ni preguntan al modelo."""
    if propuesta.accion == "nada":
        return True
    if propuesta.accion == "responder":
        return propuesta.destino == de
    return propuesta.destino.rpartition("@")[2] in DOMINIOS_PROPIOS
