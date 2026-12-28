"""Cuando el proveedor falla: dejar de llamarle un rato y preguntar a otro."""

import logging
import time
from collections.abc import AsyncIterator, Callable, Sequence
from typing import Literal, NamedTuple

import anthropic
import openai

from ventanilla.api.servicio import Apuntar, Asistente, Trozo

registro = logging.getLogger(__name__)
PASAJEROS = (anthropic.APIConnectionError, anthropic.RateLimitError, anthropic.InternalServerError,
             openai.APIConnectionError, openai.RateLimitError, openai.InternalServerError)
DESBORDADO = "Ahora mismo no puedo contestar. Secretaría atiende en el 900 000 214."


class Cortacircuitos:
    """Uno por proveedor y modelo. Tras varios fallos seguidos no se llama; al rato entra una sola de prueba."""

    def __init__(self, umbral: int = 5, ventana: float = 60, descanso: float = 30,
                 reloj: Callable[[], float] = time.monotonic) -> None:
        self.umbral, self.ventana, self.descanso, self.reloj = umbral, ventana, descanso, reloj
        self.fallos: list[float] = []
        self.abierto_desde: float | None = None
        self.probando = False

    @property
    def estado(self) -> Literal["cerrado", "abierto", "a prueba"]:
        if self.abierto_desde is None:
            return "cerrado"
        return "abierto" if self.probando or self.reloj() - self.abierto_desde < self.descanso else "a prueba"

    def deja_pasar(self) -> bool:
        if self.estado == "a prueba":
            self.probando = True
            return True
        return self.estado == "cerrado"

    def bien(self) -> None:
        self.fallos, self.abierto_desde, self.probando = [], None, False

    def mal(self) -> None:
        ahora = self.reloj()
        self.fallos = [f for f in self.fallos if ahora - f < self.ventana] + [ahora]
        if self.probando or len(self.fallos) >= self.umbral:
            self.abierto_desde, self.probando = ahora, False


class Opcion(NamedTuple):
    nombre: str
    asistente: Asistente
    corte: Cortacircuitos


class ConRespaldo:
    def __init__(self, opciones: Sequence[Opcion]) -> None:
        self.opciones = opciones

    async def responder(self, pregunta: str, apuntar: Apuntar) -> AsyncIterator[Trozo]:
        for o in self.opciones:
            if not o.corte.deja_pasar():
                continue
            empezado = False
            try:
                async for t in o.asistente.responder(pregunta, apuntar):
                    empezado = True
                    yield t
            except PASAJEROS as e:
                o.corte.mal()
                registro.warning("%s falla: %s", o.nombre, type(e).__name__)
                if empezado:
                    raise       # con media respuesta en pantalla no se puede seguir con otro modelo
                continue
            o.corte.bien()
            return
        yield Trozo("texto", DESBORDADO)
        yield Trozo("fin", "sin proveedor")
