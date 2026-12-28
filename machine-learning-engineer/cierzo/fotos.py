"""Las fotos como tensores y una red de convoluciones desde cero."""
import sys
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from torch import nn
from torch.utils.data import DataLoader, Dataset
from torchvision.transforms import v2

from generar_fotos import CLASES

MEDIA = [0.485, 0.456, 0.406]
DESV = [0.229, 0.224, 0.225]


class Fotos(Dataset):
    """Una foto cada vez: abrir, transformar y devolver con su clase."""
    def __init__(self, parte, girar=False, limite=None, lado=128):
        self.rutas = [(r, i) for i, c in enumerate(CLASES)
                      for r in sorted(Path("datos/fotos", parte, c).glob("*.jpg"))[:limite]]
        cambios = [v2.RandomHorizontalFlip(), v2.RandomVerticalFlip(), v2.RandomRotation(180, fill=70),
                   v2.ColorJitter(0.3, 0.2)] if girar else []
        self.pasos = v2.Compose([v2.ToImage(), v2.Resize((lado, lado), antialias=True), *cambios,
                                 v2.ToDtype(torch.float32, scale=True), v2.Normalize(MEDIA, DESV)])

    def __len__(self):
        return len(self.rutas)

    def __getitem__(self, i):
        ruta, clase = self.rutas[i]
        return self.pasos(Image.open(ruta).convert("RGB")), clase


def bloque(entra, sale):
    return nn.Sequential(nn.Conv2d(entra, sale, 3, padding=1, bias=False), nn.BatchNorm2d(sale), nn.ReLU(), nn.MaxPool2d(2))


def convoluciones():
    """Cada bloque mira más lejos y reduce la foto a la mitad: 128, 64, 32, 16, 8."""
    return nn.Sequential(bloque(3, 16), bloque(16, 32), bloque(32, 64), bloque(64, 96),
                         nn.AdaptiveAvgPool2d(1), nn.Flatten(), nn.Linear(96, len(CLASES)))


def entrenar(modelo, carga, epocas, opt, plan=None):
    perdida = nn.CrossEntropyLoss()
    for _ in range(epocas):
        modelo.train()
        for x, y in carga:
            opt.zero_grad()
            perdida(modelo(x), y).backward()
            opt.step()
            if plan:
                plan.step()


@torch.no_grad()
def acertar(modelo, carga):
    """Acierto total y tabla de confusión: filas, la verdad; columnas, lo que dijo."""
    modelo.eval()
    tabla = np.zeros((len(CLASES),) * 2, int)
    for x, y in carga:
        np.add.at(tabla, (y.numpy(), modelo(x).argmax(1).numpy()), 1)
    return tabla.trace() / tabla.sum(), tabla


def main(epocas=15):
    for girar in (False, True):
        torch.manual_seed(0)
        inicio, modelo = time.time(), convoluciones()
        opt = torch.optim.AdamW(modelo.parameters(), lr=3e-3, weight_decay=0.05)
        carga = DataLoader(Fotos("entreno", girar), 32, shuffle=True)
        plan = torch.optim.lr_scheduler.OneCycleLR(opt, 3e-3, total_steps=epocas * len(carga))
        entrenar(modelo, carga, epocas, opt, plan)
        tr, _ = acertar(modelo, DataLoader(Fotos("entreno"), 64))
        va, tabla = acertar(modelo, DataLoader(Fotos("validacion"), 64))
        print(f"girar={girar}: entreno {tr:.1%} · validación {va:.1%} · {time.time() - inicio:.0f} s")
        print(tabla)
    torch.save(modelo.state_dict(), "modelos/convoluciones.pt")


if __name__ == "__main__":
    sys.exit(main())
