"""Compara modelos sobre los mismos mensajes: acierto, tiempo y coste por acierto.

uv run python -m ventanilla.elige datos/buzon.jsonl claude-opus-5-6 claude-haiku-5-5
"""

import asyncio
import json
import statistics
import sys
import time
from pathlib import Path

import anthropic
from pydantic import BaseModel, ValidationError

from ventanilla.config import leer_ajustes
from ventanilla.coste import coste
from ventanilla.modelos import Etiqueta

SISTEMA = "Clasifica el mensaje que recibe la secretaría de una universidad."


class Caso(BaseModel):
    id: str
    texto: str
    tema: str
    urgente: bool


class Resultado(BaseModel):
    caso: str
    tema: str | None        # None: la llamada no dio una etiqueta válida
    acierto: bool
    segundos: float
    usd: float


async def probar(cliente: anthropic.AsyncAnthropic, modelo: str, caso: Caso) -> Resultado:
    inicio = time.perf_counter()
    try:
        m = await cliente.messages.parse(
            model=modelo, max_tokens=1024, system=SISTEMA,
            messages=[{"role": "user", "content": caso.texto}], output_format=Etiqueta,
        )
    except ValidationError:     # se cobra, pero sin respuesta no sabemos cuánto
        return Resultado(caso=caso.id, tema=None, acierto=False,
                         segundos=time.perf_counter() - inicio, usd=0)
    tema = m.parsed_output.tema if m.parsed_output else None
    return Resultado(caso=caso.id, tema=tema, acierto=tema == caso.tema,
                     segundos=time.perf_counter() - inicio, usd=coste(modelo, m.usage))


async def probar_todos(cliente: anthropic.AsyncAnthropic, modelo: str,
                       casos: list[Caso], a_la_vez: int = 5) -> list[Resultado]:
    turnos = asyncio.Semaphore(a_la_vez)

    async def uno(caso: Caso) -> Resultado:
        async with turnos:
            return await probar(cliente, modelo, caso)

    async with asyncio.TaskGroup() as grupo:
        tareas = [grupo.create_task(uno(c)) for c in casos]
    return [t.result() for t in tareas]


def resumen(modelo: str, r: list[Resultado]) -> str:
    aciertos = sum(x.acierto for x in r)
    tiempos = sorted(x.segundos for x in r)
    usd = sum(x.usd for x in r)
    por_mil = f"{usd / aciertos * 1000:.4f}" if aciertos else "sin aciertos"
    return (f"{modelo:<20} {aciertos:>3} de {len(r)}   mediana {statistics.median(tiempos):.2f} s   "
            f"p95 {tiempos[int(len(r) * 0.95) - 1]:.2f} s   USD por 1.000 aciertos: {por_mil}")


async def main(ruta: str, modelos: list[str]) -> None:
    casos = [Caso.model_validate_json(x) for x in Path(ruta).read_text("utf-8").splitlines()]
    ajustes = leer_ajustes()
    async with anthropic.AsyncAnthropic(api_key=ajustes.clave.get_secret_value(),
                                        base_url=ajustes.base_url) as cliente:
        for modelo in modelos:
            r = await probar_todos(cliente, modelo, casos)
            print(resumen(modelo, r))
            fallos = [x.model_dump(include={"caso", "tema"}) for x in r if not x.acierto]
            print("  fallos:", json.dumps(fallos, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1], sys.argv[2:]))
