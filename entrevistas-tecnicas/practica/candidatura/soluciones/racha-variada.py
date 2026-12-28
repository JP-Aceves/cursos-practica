import sys


def resolver(texto: str) -> str:
    deportes = texto.split()[1:]
    ultima = {}
    inicio = mejor = 0
    for fin, deporte in enumerate(deportes):
        if ultima.get(deporte, -1) >= inicio:
            inicio = ultima[deporte] + 1
        ultima[deporte] = fin
        mejor = max(mejor, fin - inicio + 1)
    return str(mejor)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
