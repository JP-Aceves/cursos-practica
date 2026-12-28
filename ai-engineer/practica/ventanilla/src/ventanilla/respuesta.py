"""Clasifica, comprueba y solo entonces redacta. Dos llamadas con una puerta en medio."""

import anthropic

from ventanilla.cliente import Respuesta, preguntar_claude
from ventanilla.modelos import Etiqueta

A_UNA_PERSONA = "Este mensaje lo contesta una persona."
SISTEMA = """Redactas el borrador de una respuesta de la secretaría.
Máximo cinco líneas. Si falta un dato, pídelo. No prometas plazos."""


def puerta(etiqueta: Etiqueta) -> bool:
    """Solo pasan al borrador los temas conocidos, sin prisa y con seguridad alta."""
    return etiqueta.tema != "otro" and not etiqueta.urgente and etiqueta.seguridad >= 0.8


def borrador(cliente: anthropic.Anthropic, modelo: str, mensaje: str, etiqueta: Etiqueta) -> str:
    if not puerta(etiqueta):
        return A_UNA_PERSONA
    r: Respuesta = preguntar_claude(cliente, modelo, SISTEMA, f"<mensaje>{mensaje}</mensaje>")
    return r.texto if r.completa else A_UNA_PERSONA
