import heapq
import sys


def resolver(texto: str) -> str:
    lineas = texto.splitlines()
    listas = [list(map(int, x.split()))[1:] for x in lineas[1:]]
    cola = [(lista[0], i, 0) for i, lista in enumerate(listas) if lista]
    heapq.heapify(cola)
    salida = []
    while cola:
        valor, i, j = heapq.heappop(cola)
        salida.append(valor)
        if j + 1 < len(listas[i]):
            heapq.heappush(cola, (listas[i][j + 1], i, j + 1))
    return " ".join(map(str, salida))


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
