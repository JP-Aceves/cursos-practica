import sys


def resolver(texto: str) -> str:
    vistos = set()
    for asiento in texto.split()[1:]:
        if asiento in vistos:
            return asiento
        vistos.add(asiento)
    return "ninguno"


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
