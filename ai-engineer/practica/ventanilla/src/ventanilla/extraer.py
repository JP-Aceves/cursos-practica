"""Saca datos validados de un mensaje, con salida estructurada."""

import anthropic
from pydantic import BaseModel, ConfigDict, ValidationError

SISTEMA = "Extrae los datos del mensaje. Si un dato no aparece, déjalo vacío. No lo deduzcas."


class Datos(BaseModel):
    model_config = ConfigDict(extra="forbid")

    nombre: str
    dni: str | None
    fecha: str | None


class SinDatos(Exception):
    """El modelo no terminó o su salida no vale."""


def extraer(cliente: anthropic.Anthropic, modelo: str, mensaje: str) -> Datos:
    try:
        m = cliente.messages.parse(
            model=modelo, max_tokens=1024, system=SISTEMA,
            messages=[{"role": "user", "content": mensaje}],
            output_format=Datos,
        )
    except ValidationError as error:            # texto cortado o que no cumple la forma
        raise SinDatos("no cumple la forma") from error
    if m.stop_reason != "end_turn" or m.parsed_output is None:
        raise SinDatos(m.stop_reason)
    return m.parsed_output


def dudosos(datos: Datos, mensaje: str) -> list[str]:
    """Los campos cuyo valor no está escrito en el mensaje."""
    return [campo for campo, valor in datos.model_dump().items()
            if valor and valor not in mensaje]
