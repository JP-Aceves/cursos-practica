"""Lo que no se puede tener a la vez, con una igualdad de colegio."""


def error_obligado(aptas, valor, encontradas) -> float:
    """Tasa de no aptas elegidas que sale, quieras o no.

    aptas: parte del grupo que es apta. valor: de las elegidas, cuántas
    son aptas. encontradas: de las aptas, cuántas se eligen.
    """
    return aptas / (1 - aptas) * (1 - valor) / valor * encontradas


if __name__ == "__main__":
    for grupo, aptas in {"H": 0.505, "M": 0.457}.items():
        e = error_obligado(aptas, valor=0.74, encontradas=0.45)
        print(f"{grupo}: {aptas:.1%} aptas, {e:.1%} de las no aptas")
