import sys


def resolver(texto: str) -> str:
    precios = list(map(int, texto.split()[1:]))
    espera = [0] * len(precios)
    pila = []
    for hoy, precio in enumerate(precios):
        while pila and precios[pila[-1]] < precio:
            dia = pila.pop()
            espera[dia] = hoy - dia
        pila.append(hoy)
    return " ".join(map(str, espera))


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
