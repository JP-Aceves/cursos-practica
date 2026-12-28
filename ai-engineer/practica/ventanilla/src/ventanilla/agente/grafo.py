"""El mismo agente con LangGraph: guarda cada paso y se para antes de anular."""

import json
import sqlite3
from pathlib import Path
from typing import Any

from langchain_anthropic import ChatAnthropic
from langchain_core.messages import AIMessage, SystemMessage, ToolMessage
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.graph.state import CompiledStateGraph
from langgraph.prebuilt import tools_condition
from langgraph.types import interrupt

from ventanilla.agente.bucle import SISTEMA
from ventanilla.agente.herramientas import TOOLS, Despachador

PELIGROSAS = {"solicitud_anular"}


def crear_grafo(modelo: ChatAnthropic, ejecutar: Despachador, memoria: Path) -> CompiledStateGraph[Any, Any, Any, Any]:
    con_herramientas = modelo.bind_tools([dict(t) for t in TOOLS])

    def pensar(estado: MessagesState) -> dict[str, Any]:
        return {"messages": [con_herramientas.invoke([SystemMessage(SISTEMA), *estado["messages"]])]}

    def actuar(estado: MessagesState) -> dict[str, Any]:
        ultimo = estado["messages"][-1]
        assert isinstance(ultimo, AIMessage)
        # Primero todas las preguntas y después los efectos: al reanudar, el nodo empieza otra vez desde aquí.
        permisos = {c["id"]: interrupt({"accion": c["name"], "argumentos": c["args"]}) == "sí"
                    for c in ultimo.tool_calls if c["name"] in PELIGROSAS}
        salida = []
        for c in ultimo.tool_calls:
            if permisos.get(c["id"], True):
                r = ejecutar(c["name"], c["args"], str(c["id"]))
                salida.append(ToolMessage(r.texto, tool_call_id=c["id"], status="error" if r.error else "success"))
            else:
                salida.append(ToolMessage("La persona no lo ha permitido. No se puede repetir.", tool_call_id=c["id"],
                                          status="error"))
        return {"messages": salida}

    g = StateGraph(MessagesState)
    g.add_node("pensar", pensar)  # type: ignore[call-overload]
    g.add_node("tools", actuar)  # type: ignore[call-overload]
    g.add_edge(START, "pensar")
    g.add_conditional_edges("pensar", tools_condition)
    g.add_edge("tools", "pensar")
    return g.compile(checkpointer=SqliteSaver(sqlite3.connect(memoria, check_same_thread=False)))


def pendiente(grafo: CompiledStateGraph[Any, Any, Any, Any], hilo: str) -> str | None:
    """Lo que espera el permiso de una persona, si hay algo."""
    pausas = grafo.get_state({"configurable": {"thread_id": hilo}}).interrupts
    return json.dumps(pausas[0].value, ensure_ascii=False) if pausas else None
