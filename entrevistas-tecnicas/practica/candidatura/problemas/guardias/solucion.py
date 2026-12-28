import sys


def resolver(texto: str) -> str:
    antes = ahora = 0
    for euros in map(int, texto.split()[1:]):
        antes, ahora = ahora, max(ahora, antes + euros)
    return str(ahora)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
