"""Dos pruebas antes de entrenar, y cinco fallos que no dan ningún error."""
import math

import torch
from torch import nn

from red import Red, datos, evaluar, lotes


def pruebas(X, y):
    """La pérdida al empezar y un lote pequeño aprendido de memoria."""
    torch.manual_seed(0)
    modelo, perdida = Red(), nn.BCEWithLogitsLoss()
    print(f"al empezar {perdida(modelo(X), y).item():.3f} · lo esperado {math.log(2):.3f}")
    xb, yb = X[:32], y[:32]
    opt = torch.optim.AdamW(modelo.parameters(), lr=1e-2)
    for _ in range(400):
        opt.zero_grad()
        error = perdida(modelo(xb), yb)
        error.backward()
        opt.step()
    print(f"32 envíos de memoria: {error.item():.4f}")


def entrenar(X, y, V, v, fallo, epocas=3):
    torch.manual_seed(0)
    modelo, perdida = Red(olvido=0.3), nn.BCEWithLogitsLoss()
    opt = torch.optim.AdamW(modelo.parameters(), lr=1e-3)
    if fallo == "escala sin igualar":
        X, V = X * torch.tensor([1, 1, 1, 1, 1000] + [1] * 5), V * torch.tensor([1, 1, 1, 1, 1000] + [1] * 5)
    if fallo == "respuestas descolocadas":
        y = y[torch.randperm(len(y))]
    for _ in range(epocas):
        modelo.train()
        for xb, yb in lotes(X, y, 256):
            if fallo != "sin vaciar gradientes":
                opt.zero_grad()
            salida = modelo(xb)
            if fallo == "sigmoide dos veces":
                salida = salida.sigmoid()
            perdida(salida, yb).backward()
            opt.step()
    if fallo == "sin eval() al medir":
        with torch.no_grad():
            from sklearn.metrics import roc_auc_score
            modelo.train()
            return perdida(modelo(V), v).item(), roc_auc_score(v, modelo(V))
    return evaluar(modelo, V, v, perdida)[:2]


def main():
    (X, y), (V, v), _ = datos()
    pruebas(X, y)
    for fallo in ("ninguno", "sin vaciar gradientes", "sigmoide dos veces", "sin eval() al medir",
                  "escala sin igualar", "respuestas descolocadas"):
        p, auc = entrenar(X, y, V, v, fallo)
        print(f"{fallo:24} pérdida {p:.3f}  AUC {auc:.3f}")


if __name__ == "__main__":
    main()
