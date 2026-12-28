import sys


def resolver(texto: str) -> str:
    niveles = list(map(int, texto.split()[1:]))
    total = sum(niveles)
    mejor = total

    def explorar(i: int, suma: int) -> None:
        nonlocal mejor
        if i == len(niveles):
            mejor = min(mejor, abs(total - 2 * suma))
            return
        explorar(i + 1, suma + niveles[i])
        explorar(i + 1, suma)

    explorar(0, 0)
    return str(mejor)


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
