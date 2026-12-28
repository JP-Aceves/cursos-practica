import sys


def resolver(texto: str) -> str:
    abiertas = []
    for posicion, etiqueta in enumerate(texto.split()[1:], start=1):
        if not etiqueta.startswith("/"):
            abiertas.append(etiqueta)
        elif not abiertas or abiertas.pop() != etiqueta[1:]:
            return f"falla {posicion}"
    return "bien" if not abiertas else f"sin cerrar {len(abiertas)}"


if __name__ == "__main__":
    print(resolver(sys.stdin.read()))
