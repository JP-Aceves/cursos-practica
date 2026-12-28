"""¿Cuánto cálculo costó un modelo? Los umbrales son de la ley."""

USO_GENERAL = 1e23  # indicio de la Comisión, directrices de 2025
RIESGO_SISTEMICO = 1e25  # presunción del artículo 51


def por_maquinas(tarjetas, horas, flops, uso=1.0) -> float:
    return tarjetas * horas * 3600 * flops * uso


def por_tamano(parametros, palabras) -> float:
    return 6 * parametros * palabras


if __name__ == "__main__":
    casos = {
        "Transformer grande, 2017": por_maquinas(8, 84, 9.5e12),
        "7.000 M, 2 billones de trozos": por_tamano(7e9, 2e12),
        "3.000 M, 18 billones de trozos": por_tamano(3e9, 18e12),
        "400.000 M, 15 billones de trozos": por_tamano(4e11, 15e12),
    }
    for nombre, c in casos.items():
        print(f"{nombre:34} {c:.1e}", c > USO_GENERAL, c > RIESGO_SISTEMICO)
