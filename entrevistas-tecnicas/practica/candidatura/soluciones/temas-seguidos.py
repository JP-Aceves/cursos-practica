import sys


def resolver(texto: str) -> str:
    _, limite, *minutos = map(int, texto.split())
    inicio = suma = mejor = 0
    for fin, m in enumerate(minutos):
        suma += m
        while suma > limite:
            suma -= minutos[inicio]
            inicio += 1
        mejor = max(mejor, fin - inicio + 1)
    return str(mejor)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
