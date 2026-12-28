"""Un codificador que ya sabe castellano aprende nuestros seis tipos de mensaje."""
import sys
import time

import torch
from torch import nn
from transformers import AutoModelForSequenceClassification, AutoTokenizer

from atencion import TIPOS
from base import mensajes

MODELO = "intfloat/multilingual-e5-small"


def preparar(tok, filas):
    lote = tok([f["texto"] for f in filas], padding=True, truncation=True, max_length=64, return_tensors="pt")
    return lote, torch.tensor([TIPOS.index(f["tipo"]) for f in filas])


@torch.inference_mode()
def acertar(modelo, tok, filas):
    modelo.eval()
    bien = 0
    for i in range(0, len(filas), 50):
        lote, y = preparar(tok, filas[i:i + 50])
        bien += (modelo(**lote).logits.argmax(1) == y).sum().item()
    return bien / len(filas)


def entrenar(modelo, tok, filas, epocas, ritmo=5e-5, tam=16):
    cabeza = [p for n, p in modelo.named_parameters() if n.startswith("classifier")]
    cuerpo = [p for n, p in modelo.named_parameters() if not n.startswith("classifier")]
    opt = torch.optim.AdamW([{"params": cuerpo, "lr": ritmo}, {"params": cabeza, "lr": 1e-3}], weight_decay=0.01)
    pasos = epocas * -(-len(filas) // tam)
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, [ritmo, 1e-3], total_steps=pasos, pct_start=0.1)
    for _ in range(epocas):
        modelo.train()
        for i in torch.randperm(len(filas)).split(tam):
            lote, y = preparar(tok, [filas[j] for j in i])
            opt.zero_grad()
            nn.functional.cross_entropy(modelo(**lote).logits, y).backward()
            nn.utils.clip_grad_norm_(modelo.parameters(), 1.0)
            opt.step()
            plan.step()


def main(epocas=3):
    torch.manual_seed(0)
    tok = AutoTokenizer.from_pretrained(MODELO)
    modelo = AutoModelForSequenceClassification.from_pretrained(MODELO, num_labels=len(TIPOS), dtype=torch.float32)
    print(f"{sum(p.numel() for p in modelo.parameters()) / 1e6:.0f} millones de pesos")
    inicio = time.time()
    entrenar(modelo, tok, mensajes("entreno"), epocas)
    print(f"{time.time() - inicio:.0f} s · fácil {acertar(modelo, tok, mensajes('facil')):.1%} · "
          f"prueba {acertar(modelo, tok, mensajes('prueba')):.1%}")
    modelo.save_pretrained("modelos/mensajes")
    tok.save_pretrained("modelos/mensajes")


if __name__ == "__main__":
    sys.exit(main())
