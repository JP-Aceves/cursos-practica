"""Una red que ya sabe mirar: congelada, ajustada o desde cero, con pocas y con muchas fotos."""
import json
import time

import timm
import torch
from sklearn.linear_model import LogisticRegression
from torch.utils.data import DataLoader

from fotos import CLASES, Fotos, acertar, entrenar

RED = "resnet18.a1_in1k"


def rasgos(modelo, datos):
    """Cada foto se convierte en 512 números; la red no se entrena."""
    modelo.eval()
    with torch.inference_mode():
        partes = [(modelo(x), y) for x, y in DataLoader(datos, 64)]
    return torch.cat([p[0] for p in partes]).numpy(), torch.cat([p[1] for p in partes]).numpy()


def congelada(por_clase):
    cuerpo = timm.create_model(RED, pretrained=True, num_classes=0)
    clasificador = LogisticRegression(max_iter=3000).fit(*rasgos(cuerpo, Fotos("entreno", limite=por_clase)))
    return clasificador.score(*rasgos(cuerpo, Fotos("validacion")))


def ajustada(por_clase, preentrenada=True, pasos=225):
    """El cuerpo aprende despacio y la capa nueva, diez veces más deprisa. Los mismos pasos, haya muchas fotos o pocas."""
    torch.manual_seed(0)
    modelo = timm.create_model(RED, pretrained=preentrenada, num_classes=len(CLASES))
    cabeza = list(modelo.get_classifier().parameters())
    cuerpo = [p for n, p in modelo.named_parameters() if not n.startswith("fc.")]
    ritmo = 3e-4 if preentrenada else 3e-3
    opt = torch.optim.AdamW([{"params": cuerpo, "lr": ritmo}, {"params": cabeza, "lr": 3e-3}], weight_decay=0.05)
    carga = DataLoader(Fotos("entreno", girar=True, limite=por_clase), 16, shuffle=True, drop_last=True)
    epocas = round(pasos / len(carga))
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, [ritmo, 3e-3], total_steps=epocas * len(carga))
    entrenar(modelo, carga, epocas, opt, plan)
    return modelo, *acertar(modelo, DataLoader(Fotos("validacion"), 64))


def main():
    salida = {}
    for n in (10, 40, 150):
        inicio = time.time()
        c = congelada(n)
        t1, inicio = time.time() - inicio, time.time()
        modelo, a, tabla = ajustada(n)
        t2, inicio = time.time() - inicio, time.time()
        _, z, _ = ajustada(n, preentrenada=False)
        salida[n] = [c, a, z]
        print(f"{n:3} por clase: congelada {c:.1%} ({t1:.0f} s) · ajustada {a:.1%} ({t2:.0f} s) · desde cero {z:.1%} "
              f"({time.time() - inicio:.0f} s)", flush=True)
    print(tabla)
    torch.save(modelo.state_dict(), "modelos/cajas.pt")
    json.dump(salida, open("modelos/transferir.json", "w"))


if __name__ == "__main__":
    main()
