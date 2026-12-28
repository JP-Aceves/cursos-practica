import heapq
import sys


def leer(texto: str) -> list[tuple[int, int]]:
    n, *datos = map(int, texto.split())
    return [(datos[2 * i], datos[2 * i + 1]) for i in range(n)]


def resolver(texto: str) -> str:
    finales = []
    for inicio, fin in sorted(leer(texto)):
        if finales and finales[0] <= inicio:
            heapq.heapreplace(finales, fin)
        else:
            heapq.heappush(finales, fin)
    return str(len(finales))


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
