import sys


def resolver(texto: str) -> str:
    _, total, *billetes = map(int, texto.split())
    imposible = total + 1
    minimo = [0] + [imposible] * total
    for x in range(1, total + 1):
        for b in billetes:
            if b <= x:
                minimo[x] = min(minimo[x], minimo[x - b] + 1)
    return "no" if minimo[total] == imposible else str(minimo[total])


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
