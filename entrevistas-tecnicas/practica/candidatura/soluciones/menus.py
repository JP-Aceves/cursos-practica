import sys


def resolver(texto: str) -> str:
    _, dinero, *precios = map(int, texto.split())
    precios.sort()
    menus, actual = [], []

    def explorar(desde: int, resto: int) -> None:
        if resto == 0:
            menus.append(actual.copy())
            return
        for i in range(desde, len(precios)):
            if precios[i] > resto:
                break
            actual.append(precios[i])
            explorar(i + 1, resto - precios[i])
            actual.pop()

    explorar(0, dinero)
    return "\n".join(" ".join(map(str, m)) for m in menus) or "ninguno"


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
