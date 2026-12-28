import heapq
import sys


def resolver(texto: str) -> str:
    cola, salida = [], []
    for turno, linea in enumerate(texto.splitlines()[1:]):
        if linea.startswith("llega"):
            _, nombre, gravedad = linea.split()
            heapq.heappush(cola, (-int(gravedad), turno, nombre))
        else:
            salida.append(heapq.heappop(cola)[2] if cola else "nadie")
    return "\n".join(salida)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
