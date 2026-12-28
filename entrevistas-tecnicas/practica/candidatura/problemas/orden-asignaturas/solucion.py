import heapq
import sys


def resolver(texto: str) -> str:
    n, m, *datos = map(int, texto.split())
    faltan = [0] * (n + 1)
    abre = [[] for _ in range(n + 1)]
    for i in range(m):
        antes, despues = datos[2 * i], datos[2 * i + 1]
        abre[antes].append(despues)
        faltan[despues] += 1
    listas = [a for a in range(1, n + 1) if faltan[a] == 0]
    orden = []
    while listas:
        a = heapq.heappop(listas)
        orden.append(a)
        for b in abre[a]:
            faltan[b] -= 1
            if faltan[b] == 0:
                heapq.heappush(listas, b)
    return " ".join(map(str, orden)) if len(orden) == n else "imposible"


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
