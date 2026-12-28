import sys


def leer(texto: str) -> list[tuple[int, int]]:
    n, *datos = map(int, texto.split())
    return [(datos[2 * i], datos[2 * i + 1]) for i in range(n)]


def resolver(texto: str) -> str:
    salida = []
    for inicio, fin in sorted(leer(texto)):
        if salida and inicio <= salida[-1][1]:
            salida[-1][1] = max(salida[-1][1], fin)
        else:
            salida.append([inicio, fin])
    return "\n".join(f"{a} {b}" for a, b in salida)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
