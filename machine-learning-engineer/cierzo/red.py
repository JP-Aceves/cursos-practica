"""Una red pequeña para los envíos y el bucle que usa todo el curso."""
import sys

import torch
from sklearn.metrics import average_precision_score, roc_auc_score
from torch import nn

from base import NUMEROS, envios

CENTROS = ["Barcelona", "Bilbao", "Madrid", "Sevilla", "Zaragoza"]
APARATO = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"


def tensores(t, media, desv):
    """Números en la misma escala, el centro en cinco columnas de unos y ceros, y la respuesta."""
    numeros = torch.tensor(((t[NUMEROS] - media) / desv).to_numpy(), dtype=torch.float32)
    centro = torch.tensor(t.centro.map(CENTROS.index).to_numpy().copy())
    unos = nn.functional.one_hot(centro, len(CENTROS)).float()
    return torch.cat([numeros, unos], 1), torch.tensor(t.tarde.to_numpy().copy(), dtype=torch.float32)


def datos():
    entreno, val, nov = envios()
    media, desv = entreno[NUMEROS].mean(), entreno[NUMEROS].std()
    return [tensores(t, media, desv) for t in (entreno, val, nov)]


class Red(nn.Module):
    def __init__(self, entradas=10, ancho=64, olvido=0.0):
        super().__init__()
        self.capas = nn.Sequential(
            nn.Linear(entradas, ancho), nn.ReLU(), nn.Dropout(olvido),
            nn.Linear(ancho, ancho), nn.ReLU(), nn.Dropout(olvido),
            nn.Linear(ancho, 1))

    def forward(self, x):
        return self.capas(x).squeeze(1)              # logits: números sin pasar por la sigmoide


def lotes(X, y, tam, generador=None):
    orden = torch.randperm(len(X), generator=generador)
    for i in range(0, len(X), tam):
        cuales = orden[i:i + tam]
        yield X[cuales].to(APARATO), y[cuales].to(APARATO)


def entrenar_epoca(modelo, X, y, opt, perdida, tam=256, plan=None):
    modelo.train()
    total = 0.0
    for xb, yb in lotes(X, y, tam):
        opt.zero_grad()                              # 1. vaciar
        error = perdida(modelo(xb), yb)              # 2. predecir y medir
        error.backward()                             # 3. derivar
        opt.step()                                   # 4. mover los pesos
        if plan:
            plan.step()
        total += error.detach() * len(xb)
    return (total / len(X)).item()


@torch.no_grad()
def evaluar(modelo, X, y, perdida):
    modelo.eval()
    logits = modelo(X.to(APARATO)).cpu()
    return perdida(logits, y).item(), roc_auc_score(y, logits), average_precision_score(y, logits)


def main(epocas=12):
    torch.manual_seed(0)
    (X, y), (V, v), _ = datos()
    modelo, perdida = Red().to(APARATO), nn.BCEWithLogitsLoss()
    opt = torch.optim.AdamW(modelo.parameters(), lr=1e-3)
    print(APARATO, sum(p.numel() for p in modelo.parameters()), "pesos")
    for epoca in range(epocas):
        tr = entrenar_epoca(modelo, X, y, opt, perdida)
        va, auc, ap = evaluar(modelo, V, v, perdida)
        print(f"{epoca + 1:2}  entreno {tr:.4f}  validación {va:.4f}  AUC {auc:.3f}  AP {ap:.3f}")
    torch.save(modelo.state_dict(), "modelos/red.pt")


if __name__ == "__main__":
    sys.exit(main())
