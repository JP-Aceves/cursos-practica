import sys
from collections import deque

VECINAS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def resolver(texto: str) -> str:
    mapa = texto.split()[2:]
    origen = next((f, fila.index("T")) for f, fila in enumerate(mapa) if "T" in fila)
    pasos = {origen: 0}
    cola = deque([origen])
    while cola:
        f, c = cola.popleft()
        if mapa[f][c] == "S":
            return str(pasos[f, c])
        for df, dc in VECINAS:
            a, b = f + df, c + dc
            if (0 <= a < len(mapa) and 0 <= b < len(mapa[0])
                    and mapa[a][b] != "#" and (a, b) not in pasos):
                pasos[a, b] = pasos[f, c] + 1
                cola.append((a, b))
    return "no"


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
