import sys


def resolver(texto: str) -> str:
    n, saldo, *bonos = map(int, texto.split())
    i, j = 0, n - 1
    while i < j:
        suma = bonos[i] + bonos[j]
        if suma == saldo:
            return f"{i + 1} {j + 1}"
        if suma < saldo:
            i += 1
        else:
            j -= 1
    return "no"


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
