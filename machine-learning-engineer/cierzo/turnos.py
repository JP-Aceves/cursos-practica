"""Servir un modelo de lenguaje: uno a uno o por lotes, y lo que cuesta cada respuesta."""
import sys
import time

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

from base import mensajes
from lora import MODELO, pregunta

EUROS_HORA = 0.20                                         # lo que pagas por la máquina, esté ocupada o no


@torch.inference_mode()
def primer_trozo(modelo, lote):
    a = time.perf_counter()
    modelo(**lote, logits_to_keep=1)
    return time.perf_counter() - a


@torch.inference_mode()
def generar(modelo, tok, lote, trozos, cache=True):
    a = time.perf_counter()
    modelo.generate(**lote, max_new_tokens=trozos, min_new_tokens=trozos, do_sample=False,
                    use_cache=cache, pad_token_id=tok.pad_token_id)
    return time.perf_counter() - a


def main(trozos=32):
    tok = AutoTokenizer.from_pretrained(MODELO, padding_side="left")
    modelo = AutoModelForCausalLM.from_pretrained(MODELO, dtype=torch.bfloat16).eval()
    textos = [pregunta(tok, m["texto"]) for m in mensajes("prueba")[:16]]
    uno = tok(textos[:1], return_tensors="pt")
    generar(modelo, tok, uno, 4)
    con, sin = (generar(modelo, tok, uno, trozos, c) for c in (True, False))
    print(f"entrada {uno['input_ids'].shape[1]} trozos · hasta el primero {primer_trozo(modelo, uno):.2f} s · "
          f"{trozos} con memoria {con:.1f} s · sin memoria {sin:.1f} s")
    for n in (1, 4, 16):
        lote = tok(textos[:n], return_tensors="pt", padding=True)
        s = generar(modelo, tok, lote, trozos)
        print(f"lote de {n:2}: {s:5.1f} s para todos · {n * trozos / s:5.1f} trozos por segundo · "
              f"{EUROS_HORA / 3600 * s / n * 1000:.3f} € por mil respuestas")


if __name__ == "__main__":
    sys.exit(main())
