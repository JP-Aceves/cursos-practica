import heapq
import sys


def resolver(texto: str) -> str:
    _, k, *marcas = map(int, texto.split())
    mejores = []
    for marca in marcas:
        if len(mejores) < k:
            heapq.heappush(mejores, marca)
        elif marca > mejores[0]:
            heapq.heapreplace(mejores, marca)
    return " ".join(map(str, sorted(mejores, reverse=True)))


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
