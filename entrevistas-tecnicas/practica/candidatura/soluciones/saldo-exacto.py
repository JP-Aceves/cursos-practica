import sys
from collections import Counter


def resolver(texto: str) -> str:
    _, objetivo, *movimientos = map(int, texto.split())
    vistos = Counter({0: 1})
    suma = total = 0
    for m in movimientos:
        suma += m
        total += vistos[suma - objetivo]
        vistos[suma] += 1
    return str(total)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
