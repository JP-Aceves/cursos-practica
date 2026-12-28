"""El mismo bucle con la API de OpenAI. Cambia dónde va cada cosa, no la idea."""

import json
from collections.abc import Sequence

import openai
from anthropic.types import ToolParam
from openai.types.responses import FunctionToolParam, ResponseInputParam

from ventanilla.agente.bucle import SISTEMA
from ventanilla.agente.herramientas import Despachador


def como_funcion(t: ToolParam) -> FunctionToolParam:
    return {"type": "function", "name": t["name"], "description": t.get("description", ""),
            "parameters": dict(t["input_schema"]), "strict": False}


def agente_openai(cliente: openai.OpenAI, modelo: str, encargo: str, tools: Sequence[ToolParam], ejecutar: Despachador,
                  max_vueltas: int = 8) -> str:
    entrada: ResponseInputParam = [{"role": "user", "content": encargo}]
    previa: str | None = None
    for _ in range(max_vueltas):
        r = cliente.responses.create(model=modelo, instructions=SISTEMA, input=entrada, previous_response_id=previa,
                                     tools=[como_funcion(t) for t in tools])
        llamadas = [x for x in r.output if x.type == "function_call"]
        if not llamadas:
            return r.output_text
        entrada = []
        for x in llamadas:
            res = ejecutar(x.name, json.loads(x.arguments), x.call_id)
            entrada.append({"type": "function_call_output", "call_id": x.call_id,
                            "output": f"Error. {res.texto}" if res.error else res.texto})
        previa = r.id
    return "He llegado al tope de vueltas sin terminar."
