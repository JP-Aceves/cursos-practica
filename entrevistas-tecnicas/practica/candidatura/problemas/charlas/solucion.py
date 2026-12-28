import sys


def leer(texto: str) -> list[tuple[int, int]]:
    n, *datos = map(int, texto.split())
    return [(datos[2 * i], datos[2 * i + 1]) for i in range(n)]


def resolver(texto: str) -> str:
    total, libre = 0, -1
    for inicio, fin in sorted(leer(texto), key=lambda c: c[1]):
        if inicio >= libre:
            total += 1
            libre = fin
    return str(total)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
