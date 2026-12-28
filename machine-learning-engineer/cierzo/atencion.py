"""La atención a mano, comprobada con PyTorch, y un Transformer diminuto que clasifica mensajes."""
import json
import math
import sys

import torch
from torch import nn

from base import mensajes
from trocear import aprender, trocear

TIPOS = ["danado", "direccion", "donde_esta", "factura", "no_recibido", "recogida"]
LARGO = 48


def atencion(q, k, v, tapar=None):
    """Cada posición pregunta (q), compara con las claves (k) y mezcla los valores (v)."""
    parecido = q @ k.transpose(-2, -1) / math.sqrt(q.size(-1))
    if tapar is not None:
        parecido = parecido.masked_fill(tapar, float("-inf"))
    pesos = parecido.softmax(-1)
    return pesos @ v, pesos


class Bloque(nn.Module):
    """Atención con varias cabezas y una red pequeña, cada una con su atajo."""
    def __init__(self, ancho=64, cabezas=4):
        super().__init__()
        self.cabezas, self.qkv, self.salida = cabezas, nn.Linear(ancho, 3 * ancho), nn.Linear(ancho, ancho)
        self.n1, self.n2 = nn.LayerNorm(ancho), nn.LayerNorm(ancho)
        self.red = nn.Sequential(nn.Linear(ancho, 4 * ancho), nn.GELU(), nn.Linear(4 * ancho, ancho))

    def forward(self, x, relleno):
        b, t, a = x.shape
        q, k, v = self.qkv(self.n1(x)).view(b, t, 3, self.cabezas, a // self.cabezas).permute(2, 0, 3, 1, 4)
        z, self.pesos = atencion(q, k, v, relleno[:, None, None, :])
        x = x + self.salida(z.transpose(1, 2).reshape(b, t, a))
        return x + self.red(self.n2(x))


class Diminuto(nn.Module):
    def __init__(self, vocabulario, ancho=64, capas=2):
        super().__init__()
        self.trozo, self.sitio = nn.Embedding(vocabulario, ancho), nn.Embedding(LARGO, ancho)
        self.bloques = nn.ModuleList(Bloque(ancho) for _ in range(capas))
        self.fin = nn.Linear(ancho, len(TIPOS))

    def forward(self, ids):
        relleno = ids == 0
        x = self.trozo(ids) + self.sitio(torch.arange(ids.size(1)))
        for b in self.bloques:
            x = b(x, relleno)
        si = (~relleno).unsqueeze(-1)
        return self.fin((x * si).sum(1) / si.sum(1))            # la media de los trozos que no son relleno


def numerar(textos, uniones, vocabulario):
    """0 es relleno y 1, trozo desconocido."""
    import re
    ids = torch.zeros(len(textos), LARGO, dtype=torch.long)
    for i, t in enumerate(textos):
        trozos = [z for p in re.findall(r"\w+|[¿?!]", t.lower()) for z in trocear(p, uniones)][:LARGO]
        ids[i, :len(trozos)] = torch.tensor([vocabulario.get(z, 1) for z in trozos])
    return ids


def comprobar():
    torch.manual_seed(0)
    q, k, v = torch.randn(3, 1, 5, 8)
    futuro = torch.triu(torch.ones(5, 5, dtype=torch.bool), 1)
    mia, pesos = atencion(q, k, v, futuro)
    suya = nn.functional.scaled_dot_product_attention(q, k, v, is_causal=True)
    print("igual que PyTorch:", torch.allclose(mia, suya, atol=1e-6))
    print(pesos[0].detach().numpy().round(2))


def main(epocas=12):
    comprobar()
    a = mensajes("entreno")
    uniones = aprender([x["texto"] for x in a], 400)
    trozos = sorted({z for x in a for p in x["texto"].lower().split() for z in trocear(p.strip(".,:¿?"), uniones)})
    vocabulario = {z: i + 2 for i, z in enumerate(trozos)}
    X, y = numerar([x["texto"] for x in a], uniones, vocabulario), torch.tensor([TIPOS.index(x["tipo"]) for x in a])
    torch.manual_seed(0)
    modelo = Diminuto(len(vocabulario) + 2)
    opt, perdida = torch.optim.AdamW(modelo.parameters(), lr=2e-3), nn.CrossEntropyLoss()
    for _ in range(epocas):
        for i in torch.randperm(len(X)).split(32):
            opt.zero_grad()
            perdida(modelo(X[i]), y[i]).backward()
            opt.step()
    modelo.eval()
    print(sum(p.numel() for p in modelo.parameters()), "pesos,", len(vocabulario), "trozos")
    for parte in ("facil", "prueba"):
        b = mensajes(parte)
        with torch.inference_mode():
            dice = modelo(numerar([x["texto"] for x in b], uniones, vocabulario)).argmax(1)
        print(f"{parte:7} acierto {(dice == torch.tensor([TIPOS.index(x['tipo']) for x in b])).float().mean():.1%}")
    json.dump({"uniones": uniones, "vocabulario": vocabulario}, open("modelos/diminuto.json", "w"), ensure_ascii=False)


if __name__ == "__main__":
    sys.exit(main())
