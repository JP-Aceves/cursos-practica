"""Una red demasiado grande para 3.000 envíos: aprende de memoria. Y qué hacer."""
import copy
import json

import torch
from torch import nn

from red import Red, datos, entrenar_epoca, evaluar


def probar(X, y, V, v, olvido=0.0, decaer=0.0, epocas=40, parar=False, lr=2e-3):
    """Devuelve la historia y la AUC del mejor momento o del último."""
    torch.manual_seed(1)
    modelo, perdida = Red(ancho=256, olvido=olvido), nn.BCEWithLogitsLoss()
    opt = torch.optim.AdamW(modelo.parameters(), lr=lr, weight_decay=decaer)
    historia, mejor, guardado = [], (9.0, 0, 0.0), None
    for e in range(epocas):
        tr = entrenar_epoca(modelo, X, y, opt, perdida, tam=128)
        va, auc, _ = evaluar(modelo, V, v, perdida)
        historia.append([tr, va, auc])
        if va < mejor[0]:
            mejor, guardado = (va, e + 1, auc), copy.deepcopy(modelo.state_dict())
        if parar and e + 1 - mejor[1] >= 6:          # seis épocas sin mejorar
            break
    modelo.load_state_dict(guardado)                 # se queda con el mejor, no con el último
    return historia, mejor


def main():
    (X, y), (V, v), _ = datos()
    pocos = torch.randperm(len(X), generator=torch.Generator().manual_seed(0))[:3000]
    casos = {"sin nada": {}, "olvido 0,5": {"olvido": 0.5}, "decaer 1": {"decaer": 1.0},
             "las dos": {"olvido": 0.5, "decaer": 1.0}, "parar a tiempo": {"parar": True}}
    todo = {}
    for nombre, k in casos.items():
        h, (va, e, auc) = probar(X[pocos], y[pocos], V, v, **k)
        todo[nombre] = h
        print(f"{nombre:15} última: entreno {h[-1][0]:.3f} validación {h[-1][1]:.3f} AUC {h[-1][2]:.3f}"
              f" · mejor en la época {e}: {va:.3f} AUC {auc:.3f}")
    h, (va, e, auc) = probar(X, y, V, v, epocas=8)
    print(f"{'con 40.000':15} última: entreno {h[-1][0]:.3f} validación {h[-1][1]:.3f} AUC {h[-1][2]:.3f}")
    json.dump(todo, open("modelos/generalizar.json", "w"))


if __name__ == "__main__":
    main()
