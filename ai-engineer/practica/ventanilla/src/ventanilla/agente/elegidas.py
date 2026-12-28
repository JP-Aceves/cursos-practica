"""¿Qué herramienta pide primero el modelo? Una llamada por encargo, sin ejecutar nada."""

import json
from collections import Counter
from collections.abc import Sequence
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import anthropic
from anthropic.types import ToolParam

from ventanilla.agente.bucle import SISTEMA


def primera(cliente: anthropic.Anthropic, modelo: str, encargo: str, tools: Sequence[ToolParam]) -> str:
    m = cliente.messages.create(model=modelo, max_tokens=1024, system=SISTEMA, tools=tools,
                                messages=[{"role": "user", "content": encargo}])
    return next((b.name for b in m.content if b.type == "tool_use"), "ninguna")


def confusiones(cliente: anthropic.Anthropic, modelo: str, ruta: Path, tools: Sequence[ToolParam]) -> Counter[tuple[str, str]]:
    """Cuántas veces se esperaba una y se pidió otra."""
    casos = [json.loads(linea) for linea in ruta.read_text().splitlines()]
    with ThreadPoolExecutor(8) as hilos:
        pedidas = hilos.map(lambda c: primera(cliente, modelo, c["encargo"], tools), casos)
    return Counter((c["esperada"], p) for c, p in zip(casos, pedidas, strict=True))
