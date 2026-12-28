import sys
from collections import deque

VECINAS = ((1, 0), (-1, 0), (0, 1), (0, -1))


def resolver(texto: str) -> str:
    mapa = texto.split()[2:]
    vistas, total = set(), 0
    for f, fila in enumerate(mapa):
        for c, celda in enumerate(fila):
            if celda != "~" or (f, c) in vistas:
                continue
            total += 1
            vistas.add((f, c))
            cola = deque([(f, c)])
            while cola:
                x, y = cola.popleft()
                for dx, dy in VECINAS:
                    a, b = x + dx, y + dy
                    if (0 <= a < len(mapa) and 0 <= b < len(fila)
                            and mapa[a][b] == "~" and (a, b) not in vistas):
                        vistas.add((a, b))
                        cola.append((a, b))
    return str(total)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
