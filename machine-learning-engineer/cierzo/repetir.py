"""La misma red con ocho semillas, contra los árboles. Y un entrenamiento cortado que sigue donde iba."""
import statistics as st

import torch
from sklearn.metrics import average_precision_score, roc_auc_score
from torch import nn

from base import arboles, envios
from red import Red, datos, entrenar_epoca, evaluar

PERDIDA = nn.BCEWithLogitsLoss()


def entrenar(X, y, semilla, epocas, seguir=None, guardar=None):
    """Con «seguir» recupera modelo, optimizador y azar; con «guardar» los deja en disco."""
    torch.manual_seed(semilla)
    modelo = Red()
    opt = torch.optim.AdamW(modelo.parameters(), lr=1e-3)
    primera = 0
    if seguir:
        p = torch.load(seguir, weights_only=True)
        modelo.load_state_dict(p["modelo"])
        opt.load_state_dict(p["opt"])
        torch.set_rng_state(p["azar"])
        primera = p["epoca"]
    for _ in range(primera, epocas):
        entrenar_epoca(modelo, X, y, opt, PERDIDA)
    if guardar:
        torch.save({"modelo": modelo.state_dict(), "opt": opt.state_dict(),
                    "azar": torch.get_rng_state(), "epoca": epocas}, guardar)
    return modelo


def iguales(a, b):
    return all(torch.equal(x, y) for x, y in zip(a.state_dict().values(), b.state_dict().values()))


def main():
    (X, y), (V, v), _ = datos()
    dos = [entrenar(X, y, 0, 2) for _ in range(2)]
    print("misma semilla, mismos pesos:", iguales(*dos))
    entrenar(X, y, 0, 1, guardar="modelos/punto.pt")
    print("cortado y seguido, mismos pesos:", iguales(dos[0], entrenar(X, y, 0, 2, seguir="modelos/punto.pt")))
    notas = [evaluar(entrenar(X, y, s, 6), V, v, PERDIDA)[1:] for s in range(8)]
    for nombre, n in zip(("AUC", "AP"), zip(*notas)):
        print(f"red, ocho semillas · {nombre} de {min(n):.3f} a {max(n):.3f} · media {st.mean(n):.3f}")
    entreno, val, _ = envios()
    p = arboles().fit(entreno, entreno.tarde).predict_proba(val)[:, 1]
    print(f"árboles            · AUC {roc_auc_score(val.tarde, p):.3f} · AP {average_precision_score(val.tarde, p):.3f}")


if __name__ == "__main__":
    main()
