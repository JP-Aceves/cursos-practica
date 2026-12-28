"""Pasa los casos por el prompt y falla si el acierto baja del mínimo.

uv run python -m ventanilla.umbral datos/buzon.jsonl --modelo claude-haiku-5-5 --minimo 0.9
"""

import argparse
import asyncio
import sys
from collections.abc import Sequence
from pathlib import Path
from typing import Literal

import anthropic
from pydantic import BaseModel, ValidationError

from ventanilla.config import leer_ajustes
from ventanilla.elige import Caso
from ventanilla.modelos import Etiqueta
from ventanilla.prompts.triaje import EJEMPLOS, VERSION, Ejemplo, construir_triaje

Esfuerzo = Literal["low", "medium", "high", "xhigh", "max"]


class Medida(BaseModel):
    """Aciertos de cada caso en varias repeticiones."""

    tasas: dict[str, float]
    tokens: int

    @property
    def media(self) -> float:
        return sum(self.tasas.values()) / len(self.tasas)

    @property
    def siempre(self) -> float:
        return sum(t == 1 for t in self.tasas.values()) / len(self.tasas)


async def medir(cliente: anthropic.AsyncAnthropic, modelo: str, casos: Sequence[Caso],
                ejemplos: Sequence[Ejemplo] = EJEMPLOS, esfuerzo: Esfuerzo = "medium",
                veces: int = 1, a_la_vez: int = 10) -> Medida:
    turnos = asyncio.Semaphore(a_la_vez)

    async def una(caso: Caso) -> tuple[bool, int]:
        sistema, turno = construir_triaje(caso.texto, ejemplos)
        async with turnos:
            try:
                m = await cliente.messages.parse(
                    model=modelo, max_tokens=2048, system=sistema,
                    messages=[{"role": "user", "content": turno}],
                    output_config={"effort": esfuerzo}, output_format=Etiqueta,
                )
            except ValidationError:
                return False, 0
        bien = m.parsed_output is not None and m.parsed_output.tema == caso.tema
        return bien, m.usage.output_tokens

    async with asyncio.TaskGroup() as grupo:
        tareas = {c.id: [grupo.create_task(una(c)) for _ in range(veces)] for c in casos}
    return Medida(
        tasas={i: sum(t.result()[0] for t in ts) / veces for i, ts in tareas.items()},
        tokens=sum(t.result()[1] for ts in tareas.values() for t in ts),
    )


async def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("casos", type=Path)
    p.add_argument("--modelo", default="claude-haiku-5-5")
    p.add_argument("--minimo", type=float, default=0.9)
    a = p.parse_args()
    casos = [Caso.model_validate_json(x) for x in a.casos.read_text("utf-8").splitlines()]
    ajustes = leer_ajustes()
    async with anthropic.AsyncAnthropic(api_key=ajustes.clave.get_secret_value(),
                                        base_url=ajustes.base_url) as cliente:
        m = await medir(cliente, a.modelo, casos)
    print(f"{VERSION} con {a.modelo}: {m.media:.1%} de {len(casos)} casos. Mínimo: {a.minimo:.0%}")
    print("Fallan:", ", ".join(i for i, t in m.tasas.items() if t < 1) or "ninguno")
    return 0 if m.media >= a.minimo else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
