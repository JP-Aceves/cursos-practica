"""El agente de siempre, con las herramientas que ofrece un servidor MCP."""

from collections.abc import Sequence

import anthropic
from anthropic.types import MessageParam, ToolParam, ToolResultBlockParam
from mcp import Client
from mcp_types import CallToolResult, TextContent

from ventanilla.agente.bucle import SISTEMA


def texto(r: CallToolResult) -> str:
    return "\n".join(c.text for c in r.content if isinstance(c, TextContent))


async def herramientas(mcp: Client, permitidas: Sequence[str]) -> list[ToolParam]:
    """Solo pasan las que has revisado. Un servidor puede añadir otras mañana."""
    lista = await mcp.list_tools()
    return [{"name": t.name, "description": t.description or "", "input_schema": t.input_schema}
            for t in lista.tools if t.name in permitidas]


async def agente_mcp(cliente: anthropic.AsyncAnthropic, modelo: str, mcp: Client, encargo: str, permitidas: Sequence[str],
                     max_vueltas: int = 8) -> str:
    tools = await herramientas(mcp, permitidas)
    mensajes: list[MessageParam] = [{"role": "user", "content": encargo}]
    for _ in range(max_vueltas):
        m = await cliente.messages.create(model=modelo, max_tokens=2048, system=SISTEMA, tools=tools, messages=mensajes)
        if m.stop_reason != "tool_use":
            return "".join(b.text for b in m.content if b.type == "text")
        resultados: list[ToolResultBlockParam] = []
        for b in m.content:
            if b.type == "tool_use":
                r = await mcp.call_tool(b.name, dict(b.input))
                resultados.append({"type": "tool_result", "tool_use_id": b.id, "content": texto(r),
                                   "is_error": bool(r.is_error)})
        mensajes += [{"role": "assistant", "content": m.content}, {"role": "user", "content": resultados}]
    return "He llegado al tope de vueltas sin terminar."
