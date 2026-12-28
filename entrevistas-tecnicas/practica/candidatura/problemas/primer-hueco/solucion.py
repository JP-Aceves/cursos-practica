import sys


def resolver(texto: str) -> str:
    abre, cierra, necesito, n, *datos = map(int, texto.split())
    citas = sorted((datos[2 * i], datos[2 * i + 1]) for i in range(n))
    libre = abre
    for inicio, fin in citas:
        if inicio - libre >= necesito:
            return str(libre)
        libre = max(libre, fin)
    return str(libre) if cierra - libre >= necesito else "no"


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
