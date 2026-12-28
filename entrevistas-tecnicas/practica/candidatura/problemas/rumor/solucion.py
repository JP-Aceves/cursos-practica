import sys
from collections import deque

VECINAS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def resolver(texto: str) -> str:
    mapa = texto.split()[2:]
    celdas = [(f, c) for f, fila in enumerate(mapa) for c, _ in enumerate(fila)]
    minuto = {(f, c): 0 for f, c in celdas if mapa[f][c] == "R"}
    cola = deque(minuto)
    while cola:
        f, c = cola.popleft()
        for df, dc in VECINAS:
            a, b = f + df, c + dc
            if (0 <= a < len(mapa) and 0 <= b < len(mapa[0])
                    and mapa[a][b] == "o" and (a, b) not in minuto):
                minuto[a, b] = minuto[f, c] + 1
                cola.append((a, b))
    if any(mapa[f][c] == "o" and (f, c) not in minuto for f, c in celdas):
        return "no"
    return str(max(minuto.values(), default=0))


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
