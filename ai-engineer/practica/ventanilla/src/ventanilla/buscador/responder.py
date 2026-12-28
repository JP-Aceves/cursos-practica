"""Responde con los fragmentos encontrados y comprueba cada cita."""

import re
from collections.abc import Sequence
from typing import NamedTuple

import anthropic
from anthropic.types import DocumentBlockParam, MessageParam

from ventanilla.buscador.base import Fragmento
from ventanilla.prompts.respuesta import INSTRUCCIONES, SIN_RESPUESTA


class Cita(NamedTuple):
    fragmento: str
    texto: str


class Contestacion(NamedTuple):
    texto: str
    citas: list[Cita]

    @property
    def se_calla(self) -> bool:
        return SIN_RESPUESTA in self.texto


def como_documento(f: Fragmento) -> DocumentBlockParam:
    return {
        "type": "document",
        "source": {"type": "text", "media_type": "text/plain", "data": f.texto},
        "title": f"{f.titulo} {f.version}. {f.seccion}",
        "citations": {"enabled": True},
    }


def responder(cliente: anthropic.Anthropic, modelo: str, pregunta: str, fragmentos: Sequence[Fragmento],
              sistema: str = INSTRUCCIONES) -> Contestacion:
    if not fragmentos:
        return Contestacion(SIN_RESPUESTA, [])
    mensaje: MessageParam = {
        "role": "user",
        "content": [*(como_documento(f) for f in fragmentos), {"type": "text", "text": pregunta}],
    }
    m = cliente.messages.create(model=modelo, max_tokens=1024, system=sistema, messages=[mensaje])
    textos, citas = [], []
    for bloque in m.content:
        if bloque.type == "text":
            textos.append(bloque.text)
            citas += [Cita(fragmentos[c.document_index].id, c.cited_text)
                      for c in bloque.citations or [] if c.type == "char_location"]
    return Contestacion("".join(textos), citas)


def cifras(texto: str) -> set[str]:
    return set(re.findall(r"\d+(?:[.,]\d+)*", texto))


def problemas(r: Contestacion, fragmentos: Sequence[Fragmento]) -> list[str]:
    """Lo que un programa puede comprobar sin preguntar a otro modelo."""
    if r.se_calla:
        return []
    por_id = {f.id: f for f in fragmentos}
    fallos = [] if r.citas else ["no cita nada"]
    fallos += [f"la cita no está en {c.fragmento}" for c in r.citas
               if c.fragmento not in por_id or c.texto not in por_id[c.fragmento].texto]
    if sueltas := cifras(r.texto) - cifras(" ".join(c.texto for c in r.citas)):
        fallos.append(f"cifras sin cita: {', '.join(sorted(sueltas))}")
    return fallos


def contestar(cliente: anthropic.Anthropic, modelo: str, pregunta: str, fragmentos: Sequence[Fragmento]) -> Contestacion:
    r = responder(cliente, modelo, pregunta, fragmentos)
    return Contestacion(SIN_RESPUESTA, []) if problemas(r, fragmentos) else r
