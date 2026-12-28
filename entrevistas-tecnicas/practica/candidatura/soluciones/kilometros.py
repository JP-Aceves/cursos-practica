import sys
from itertools import accumulate


def resolver(texto: str) -> str:
    n, q, *datos = map(int, texto.split())
    acumulado = [0, *accumulate(datos[:n])]
    preguntas = datos[n:]
    return "\n".join(
        str(acumulado[preguntas[2 * i + 1]] - acumulado[preguntas[2 * i] - 1])
        for i in range(q)
    )


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
