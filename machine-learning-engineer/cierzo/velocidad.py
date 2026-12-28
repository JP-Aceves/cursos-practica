"""Dónde se va el tiempo de un paso y qué lo acelera. Una cosa cada vez."""
import time

import timm
import torch
from torch import nn
from torch.utils.data import DataLoader

from fotos import CLASES, Fotos


def red():
    torch.manual_seed(0)
    return timm.create_model("resnet18", num_classes=len(CLASES)).train()


def paso(modelo, opt, x, y, corta=False):
    """Un paso de entrenamiento. Con corta=True, las cuentas grandes van en 16 bits."""
    opt.zero_grad()
    with torch.autocast("cpu", torch.bfloat16, enabled=corta):
        error = nn.functional.cross_entropy(modelo(x), y)
    error.backward()
    opt.step()
    return error.item()


def fotos_por_segundo(modelo, x, y, corta=False, calienta=3, veces=8):
    opt = torch.optim.AdamW(modelo.parameters(), lr=1e-4)
    for _ in range(calienta):
        paso(modelo, opt, x, y, corta)
    inicio = time.perf_counter()
    for _ in range(veces):
        paso(modelo, opt, x, y, corta)
    return veces * len(x) / (time.perf_counter() - inicio)


def leer(trabajadores):
    """Solo cargar y girar las fotos, sin red."""
    carga = DataLoader(Fotos("entreno", girar=True), 32, num_workers=trabajadores, persistent_workers=trabajadores > 0)
    list(carga)                                               # la primera vuelta arranca los procesos
    inicio = time.perf_counter()
    n = sum(len(x) for x, _ in carga)
    return n / (time.perf_counter() - inicio)


def main():
    for t in (0, 2):
        print(f"leer con {t} procesos: {leer(t):.0f} fotos/s")
    x, y = next(iter(DataLoader(Fotos("entreno"), 32, shuffle=True)))
    for hilos in (1, 2, 4):
        torch.set_num_threads(hilos)
        print(f"{hilos} hilos: {fotos_por_segundo(red(), x, y):.0f} fotos/s")
    for nombre, forma, corta in (("canales al final", True, False), ("+ 16 bits", True, True)):
        m, xx = red(), x
        if forma:
            m, xx = m.to(memory_format=torch.channels_last), x.to(memory_format=torch.channels_last)
        print(f"{nombre}: {fotos_por_segundo(m, xx, y, corta):.0f} fotos/s")
    m = torch.compile(red().to(memory_format=torch.channels_last))
    xx, inicio = x.to(memory_format=torch.channels_last), time.perf_counter()
    paso(m, torch.optim.AdamW(m.parameters()), xx, y)
    print(f"compilada: {fotos_por_segundo(m, xx, y):.0f} fotos/s, y el primer paso {time.perf_counter() - inicio:.0f} s")


if __name__ == "__main__":
    main()
