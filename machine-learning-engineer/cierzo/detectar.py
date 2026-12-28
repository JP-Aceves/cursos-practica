"""Un detector pequeño: por cada casilla de la foto, si hay un centro de caja y cuánto mide."""
import json
import time

import numpy as np
import timm
import torch
from PIL import Image
from torch import nn

from fotos import DESV, MEDIA

PASO = 16                                                 # cada casilla mide 16 × 16 píxeles


def cargar(parte):
    """Fotos normalizadas y sus rectángulos en píxeles: izquierda, arriba, derecha, abajo."""
    verdad = json.load(open(f"datos/escenas/{parte}/cajas.json"))
    x = np.stack([np.asarray(Image.open(f"datos/escenas/{parte}/{n}")) for n in verdad]) / 255
    x = torch.tensor((x - MEDIA) / DESV, dtype=torch.float32).permute(0, 3, 1, 2)
    return x, [torch.tensor(r, dtype=torch.float32) for r in verdad.values()]


def objetivos(rect, alto, ancho):
    """hay: 1 en la casilla del centro. medidas: distancia a los cuatro lados, en casillas."""
    hay, medidas = torch.zeros(alto, ancho), torch.zeros(4, alto, ancho)
    for x0, y0, x1, y1 in rect.tolist():
        cx, cy = int((x0 + x1) / 2 // PASO), int((y0 + y1) / 2 // PASO)
        px, py = (cx + 0.5) * PASO, (cy + 0.5) * PASO
        hay[cy, cx] = 1
        medidas[:, cy, cx] = torch.tensor([px - x0, py - y0, x1 - px, y1 - py]) / PASO
    return hay, medidas


class Detector(nn.Module):
    def __init__(self, preentrenada=True):
        super().__init__()
        self.cuerpo = timm.create_model("resnet18.a1_in1k", pretrained=preentrenada, features_only=True, out_indices=[3])
        self.cabeza = nn.Sequential(nn.Conv2d(256, 64, 3, padding=1), nn.ReLU(), nn.Conv2d(64, 5, 1))
        nn.init.constant_(self.cabeza[-1].bias[:1], -4)   # al empezar, casi ninguna casilla tiene caja

    def forward(self, x):
        s = self.cabeza(self.cuerpo(x)[0])
        return s[:, 0], s[:, 1:]


def perdida(hay, medidas, hay_v, medidas_v):
    """Casi todas las casillas están vacías: la que tiene caja pesa más. Las medidas solo cuentan donde hay caja."""
    si = nn.functional.binary_cross_entropy_with_logits(hay, hay_v, pos_weight=torch.tensor(8.0))
    donde = hay_v.bool().unsqueeze(1).expand_as(medidas)
    return si * 10 + nn.functional.l1_loss(medidas[donde], medidas_v[donde])


def iou(a, b):
    """Lo que comparten dos rectángulos entre lo que ocupan juntos."""
    x0, y0 = torch.maximum(a[:, None, :2], b[None, :, :2]).unbind(-1)
    x1, y1 = torch.minimum(a[:, None, 2:], b[None, :, 2:]).unbind(-1)
    comun = (x1 - x0).clamp(min=0) * (y1 - y0).clamp(min=0)
    area = lambda r: (r[:, 2] - r[:, 0]) * (r[:, 3] - r[:, 1])
    return comun / (area(a)[:, None] + area(b)[None] - comun)


def leer(hay, medidas, corte=0.05, solape=0.45):
    """De casillas a rectángulos. Si dos se pisan mucho, se queda el más seguro."""
    cy, cx = torch.nonzero(hay.sigmoid() > corte, as_tuple=True)
    seguro = hay.sigmoid()[cy, cx]
    m = medidas[:, cy, cx] * PASO
    px, py = (cx + 0.5) * PASO, (cy + 0.5) * PASO
    r = torch.stack([px - m[0], py - m[1], px + m[2], py + m[3]], 1)
    orden, quedan = seguro.argsort(descending=True).tolist(), []
    for i in orden:
        if not quedan or iou(r[i:i + 1], r[quedan]).max() < solape:
            quedan.append(i)
    return r[quedan], seguro[quedan]


def precision_media(dichos, verdades, umbral):
    """Ordena todo lo dicho por seguridad y mide la precisión cada vez que acierta una caja nueva."""
    filas = []
    for (r, s), v in zip(dichos, verdades):
        usadas = set()
        for caja, seguro in zip(r, s):
            parecido = iou(caja[None], v)[0]
            j = int(parecido.argmax())
            bien = parecido[j] >= umbral and j not in usadas
            if bien:
                usadas.add(j)
            filas.append((float(seguro), bool(bien)))
    filas.sort(reverse=True)
    bien = np.array([f[1] for f in filas])
    precision = bien.cumsum() / np.arange(1, len(bien) + 1)
    precision = np.maximum.accumulate(precision[::-1])[::-1]
    return float(precision[bien].sum() / sum(len(v) for v in verdades))


def main(epocas=14):
    torch.manual_seed(0)
    x, verdad = cargar("entreno")
    alto, ancho = x.shape[2] // PASO, x.shape[3] // PASO
    hay, med = map(torch.stack, zip(*[objetivos(r, alto, ancho) for r in verdad]))
    modelo, inicio = Detector(), time.time()
    opt = torch.optim.AdamW(modelo.parameters(), lr=5e-4, weight_decay=0.05)
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, 1e-3, total_steps=epocas * 20)
    for _ in range(epocas):
        modelo.train()
        for i in torch.randperm(len(x)).split(8):
            opt.zero_grad()
            perdida(*modelo(x[i]), hay[i], med[i]).backward()
            opt.step()
            plan.step()
    p, verdad = cargar("prueba")
    modelo.eval()
    with torch.inference_mode():
        h, m = modelo(p)
    dichos = [leer(a, b) for a, b in zip(h, m)]
    print(f"{time.time() - inicio:.0f} s · {sum(map(len, verdad))} cajas de verdad")
    for u in (0.5, 0.75, 0.9):
        print(f"AP con IoU {u}: {precision_media(dichos, verdad, u):.3f}")
    seguros = [(r[s > 0.5], s[s > 0.5]) for r, s in dichos]
    print("fotos con el número de cajas exacto:", sum(len(r) == len(v) for (r, _), v in zip(seguros, verdad)), "de", len(p))
    torch.save(modelo.state_dict(), "modelos/detector.pt")
    json.dump([r.tolist() for r, _ in seguros], open("modelos/detectadas.json", "w"))


if __name__ == "__main__":
    main()
