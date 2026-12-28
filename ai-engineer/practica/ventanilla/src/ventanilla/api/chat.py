"""Preguntar: la respuesta entera o a trozos."""

import logging
from collections.abc import AsyncIterable
from typing import Annotated

import anthropic
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.sse import EventSourceResponse, ServerSentEvent
from pydantic import BaseModel, Field

from ventanilla.api.almacen import Almacen, Turno
from ventanilla.api.errores import traducir
from ventanilla.api.servicio import Asistente
from ventanilla.api.usuarios import AjustesDep, Usuario

registro = logging.getLogger(__name__)
rutas = APIRouter(prefix="/chat", tags=["chat"])


class Pregunta(BaseModel):
    texto: str = Field(min_length=1, max_length=2000)
    conversacion: str = Field(min_length=1, max_length=40)


class Contestado(BaseModel):
    texto: str
    citas: list[str]


def el_asistente(request: Request) -> Asistente:
    asistente: Asistente = request.app.state.asistente
    return asistente


def el_almacen(request: Request) -> Almacen:
    almacen: Almacen = request.app.state.almacen
    return almacen


AsistenteDep = Annotated[Asistente, Depends(el_asistente)]
AlmacenDep = Annotated[Almacen, Depends(el_almacen)]


def con_saldo(usuario: Usuario, almacen: AlmacenDep, ajustes: AjustesDep) -> str:
    if almacen.gastado_hoy(usuario) >= ajustes.tope_diario:
        raise HTTPException(429, "Has llegado al límite de hoy. Mañana puedes seguir.")
    return usuario


ConSaldo = Annotated[str, Depends(con_saldo)]


@rutas.post("")
async def preguntar(p: Pregunta, usuario: ConSaldo, asistente: AsistenteDep, almacen: AlmacenDep) -> Contestado:
    texto, citas = "", []
    async for t in asistente.responder(p.texto, almacen.apuntar(usuario)):
        if t.tipo == "texto":
            texto += t.dato
        elif t.tipo == "cita":
            citas.append(t.dato)
    almacen.conversaciones[usuario, p.conversacion].append(Turno(pregunta=p.texto, respuesta=texto, completa=True))
    return Contestado(texto=texto, citas=citas)


@rutas.post("/stream", response_class=EventSourceResponse)
async def preguntar_en_directo(p: Pregunta, usuario: ConSaldo, asistente: AsistenteDep,
                               almacen: AlmacenDep) -> AsyncIterable[ServerSentEvent]:
    texto, completa = "", False
    try:
        async for t in asistente.responder(p.texto, almacen.apuntar(usuario)):
            if t.tipo == "texto":
                texto += t.dato
            if t.tipo == "fin":
                completa = t.dato == "end_turn"
                yield ServerSentEvent(event="fin", data={"completa": completa})
            else:
                yield ServerSentEvent(event=t.tipo, data=t.dato)
    except anthropic.AnthropicError as e:
        registro.error("corte a mitad: %s", type(e).__name__)
        yield ServerSentEvent(event="error", data=traducir(e)[1])
    finally:
        # También pasa por aquí cuando la persona cierra la pestaña.
        almacen.conversaciones[usuario, p.conversacion].append(Turno(pregunta=p.texto, respuesta=texto, completa=completa))


@rutas.get("/{conversacion}")
async def leer(conversacion: str, usuario: Usuario, almacen: AlmacenDep) -> list[Turno]:
    turnos = almacen.turnos(usuario, conversacion)
    if turnos is None:
        raise HTTPException(404, "No encuentro esa conversación.")
    return turnos
