"""Dos formas de preguntar al juez: la API de Claude o un modelo abierto en tu ordenador."""

from collections.abc import Callable
from typing import Any

import anthropic

from ventanilla.evals.juez import Preguntar


def con_claude(cliente: anthropic.Anthropic, modelo: str = "claude-opus-5-6") -> Preguntar:
    def preguntar(texto: str) -> str:
        m = cliente.messages.create(model=modelo, max_tokens=2048, output_config={"effort": "low"},
                                    messages=[{"role": "user", "content": texto}])
        return "".join(b.text for b in m.content if b.type == "text")
    return preguntar


def en_local(modelo: str = "Qwen/Qwen3-4B") -> Preguntar:
    """Descarga unos 8 GB la primera vez. Mira cuál de las dos palabras ve más probable el modelo."""
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer

    letras = AutoTokenizer.from_pretrained(modelo)
    red = AutoModelForCausalLM.from_pretrained(modelo, dtype=torch.bfloat16)
    opciones = {p: letras.encode(p, add_special_tokens=False)[0] for p in ("PASA", "FALLA")}

    def preguntar(texto: str) -> str:
        entrada: Any = letras.apply_chat_template([{"role": "user", "content": texto}], add_generation_prompt=True,
                                             enable_thinking=False, return_tensors="pt", return_dict=True)
        with torch.inference_mode():
            notas = red(input_ids=entrada["input_ids"]).logits[0, -1]
        return max(opciones, key=lambda p: float(notas[opciones[p]]))
    return preguntar


def escribe_en_local(modelo: str = "Qwen/Qwen3-1.7B", maximo: int = 120) -> Callable[[str, str], str]:
    """El asistente entero con un modelo abierto: recibe las instrucciones y el mensaje, devuelve la respuesta."""
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer

    letras = AutoTokenizer.from_pretrained(modelo)
    red: Any = AutoModelForCausalLM.from_pretrained(modelo, dtype=torch.bfloat16)

    def escribir(sistema: str, mensaje: str) -> str:
        turnos = [{"role": "system", "content": sistema}, {"role": "user", "content": mensaje}]
        entrada: Any = letras.apply_chat_template(turnos, add_generation_prompt=True, enable_thinking=False,
                                                  return_tensors="pt", return_dict=True)
        with torch.inference_mode():
            salida = red.generate(**entrada, max_new_tokens=maximo, do_sample=False)
        return str(letras.decode(salida[0][entrada["input_ids"].shape[1]:], skip_special_tokens=True)).strip()
    return escribir
