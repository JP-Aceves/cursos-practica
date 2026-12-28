"""Un modelo de lenguaje pequeño que rellena una ficha en JSON. Antes y después de ajustarlo con LoRA."""
import json
import re
import sys
import time

import torch
from peft import LoraConfig, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer

from atencion import TIPOS
from base import mensajes

MODELO = "Qwen/Qwen3-0.6B"
ORDEN = ('Lee el mensaje de un cliente de paquetería y responde solo con un JSON como {"tipo": "...", "envio": "..."}. '
         f"tipo es uno de: {', '.join(TIPOS)}. envio es el código que empieza por CZ-, o null si no lo da.")


def ficha(fila):
    """La respuesta buena. El código se saca con una regla, no con el modelo."""
    codigo = re.search(r"cz-\d{5}", fila["texto"].lower())
    return json.dumps({"tipo": fila["tipo"], "envio": codigo[0].upper() if codigo else None})


def pregunta(tok, texto):
    return tok.apply_chat_template([{"role": "system", "content": ORDEN}, {"role": "user", "content": texto}],
                                   tokenize=False, add_generation_prompt=True, enable_thinking=False)


@torch.inference_mode()
def medir(modelo, tok, filas, tam=24):
    """Cuántas respuestas son un JSON válido, aciertan el tipo y copian bien el código."""
    modelo.eval()
    tok.padding_side = "left"
    cuenta, ejemplo = {"json": 0, "tipo": 0, "envio": 0}, None
    for i in range(0, len(filas), tam):
        trozo = filas[i:i + tam]
        lote = tok([pregunta(tok, f["texto"]) for f in trozo], return_tensors="pt", padding=True)
        salida = modelo.generate(**lote, max_new_tokens=36, do_sample=False, pad_token_id=tok.pad_token_id)
        for f, s in zip(trozo, tok.batch_decode(salida[:, lote["input_ids"].shape[1]:], skip_special_tokens=True)):
            ejemplo = ejemplo or s.strip()
            try:
                dice, buena = json.loads(s), json.loads(ficha(f))
                cuenta["json"] += 1
                cuenta["tipo"] += dice["tipo"] == buena["tipo"]
                cuenta["envio"] += dice["envio"] == buena["envio"]
            except (ValueError, KeyError, TypeError):
                pass
    return {k: round(v / len(filas), 3) for k, v in cuenta.items()}, ejemplo


def entrenar(modelo, tok, filas, tam=8, ritmo=5e-4):
    """La pérdida solo cuenta en la respuesta: la pregunta se tapa con -100."""
    tok.padding_side = "right"
    opt = torch.optim.AdamW([p for p in modelo.parameters() if p.requires_grad], lr=ritmo)
    pasos = [filas[i:i + tam] for i in range(0, len(filas), tam)]
    modelo.train()
    for n, trozo in enumerate(pasos):
        for g in opt.param_groups:
            g["lr"] = ritmo * (1 - n / len(pasos))
        antes = [pregunta(tok, f["texto"]) for f in trozo]
        lote = tok([a + ficha(f) + tok.eos_token for a, f in zip(antes, trozo)], return_tensors="pt", padding=True)
        etiquetas = lote["input_ids"].masked_fill(lote["attention_mask"] == 0, -100)
        for i, a in enumerate(antes):
            etiquetas[i, :len(tok(a)["input_ids"])] = -100
        opt.zero_grad()
        error = modelo(**lote, labels=etiquetas).loss
        error.backward()
        opt.step()
        if n % 15 == 0:
            print(f"paso {n:3}  pérdida {error.item():.3f}", flush=True)


def main(ejemplos=480, prueba=120):
    torch.manual_seed(0)
    tok = AutoTokenizer.from_pretrained(MODELO)
    base = AutoModelForCausalLM.from_pretrained(MODELO, dtype=torch.bfloat16)
    filas = mensajes("prueba")[:prueba]
    print("antes  :", *medir(base, tok, filas), flush=True)
    modelo = get_peft_model(base, LoraConfig(r=8, lora_alpha=16, target_modules="all-linear", task_type="CAUSAL_LM"))
    modelo.print_trainable_parameters()
    inicio = time.time()
    entrenar(modelo, tok, mensajes("entreno")[:ejemplos])
    print(f"{time.time() - inicio:.0f} s de entreno")
    print("después:", *medir(modelo, tok, filas))
    modelo.save_pretrained("modelos/lora")


if __name__ == "__main__":
    sys.exit(main())
