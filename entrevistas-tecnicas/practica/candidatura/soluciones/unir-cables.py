import heapq
import sys


def resolver(texto: str) -> str:
    cables = list(map(int, texto.split()[1:]))
    heapq.heapify(cables)
    coste = 0
    while len(cables) > 1:
        junto = heapq.heappop(cables) + heapq.heappop(cables)
        coste += junto
        heapq.heappush(cables, junto)
    return str(coste)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
