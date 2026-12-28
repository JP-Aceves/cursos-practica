"""Un autograd de juguete: cada número recuerda de dónde viene. Se compara con PyTorch."""
import math

import torch


class Valor:
    def __init__(self, dato, padres=()):
        self.dato, self.padres, self.grad = dato, padres, 0.0     # padres: (de quién viene, cuánto le afecta)

    def __add__(self, otro):
        return Valor(self.dato + otro.dato, ((self, 1.0), (otro, 1.0)))

    def __mul__(self, otro):
        return Valor(self.dato * otro.dato, ((self, otro.dato), (otro, self.dato)))

    def sigmoide(self):
        s = 1 / (1 + math.exp(-self.dato))
        return Valor(s, ((self, s * (1 - s)),))

    def atras(self):
        """Ordena el grafo y reparte la derivada desde el final hasta el principio."""
        orden, vistos = [], set()

        def visitar(v):
            if v not in vistos:
                vistos.add(v)
                for padre, _ in v.padres:
                    visitar(padre)
                orden.append(v)

        visitar(self)
        self.grad = 1.0
        for v in reversed(orden):
            for padre, local in v.padres:
                padre.grad += local * v.grad                      # regla de la cadena


def main():
    w, x, b = Valor(0.8), Valor(-2.0), Valor(1.0)
    salida = (w * x + b).sigmoide()
    salida.atras()
    print(f"de juguete: salida {salida.dato:.4f}  dw {w.grad:.4f}  db {b.grad:.4f}")
    w, b = torch.tensor(0.8, requires_grad=True), torch.tensor(1.0, requires_grad=True)
    salida = torch.sigmoid(w * -2.0 + b)
    salida.backward()
    print(f"PyTorch   : salida {salida.item():.4f}  dw {w.grad.item():.4f}  db {b.grad.item():.4f}")
    torch.sigmoid(w * -2.0 + b).backward()                        # segunda vez, sin vaciar
    print(f"sin vaciar: dw {w.grad.item():.4f}")


if __name__ == "__main__":
    main()
