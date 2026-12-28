"""Lo que el esquema no ve: un centro que de una semana a otra cuenta distinto."""

import sys

import pandas as pd

from compas import config

MIRAR = ["visitas_4s", "dias_sin_venir"]


def saltos(antes: pd.DataFrame, ahora: pd.DataFrame, veces: float = 1.5) -> list[str]:
    """Compara cada centro con su semana anterior, descontando lo que cambian todos."""
    avisos = []
    for col in MIRAR:
        razon = (ahora.groupby("centro")[col].mean() + 1) / (
            antes.groupby("centro")[col].mean() + 1
        )
        razon = razon / razon.median()
        for centro, r in razon.items():
            if r > veces or r < 1 / veces:
                avisos.append(f"centro {centro}: {col} x{r:.2f}")
    return avisos


def main() -> None:
    hoy = config.leer()["datos"]["hoy"]
    fotos = sorted(config.crudo().glob("socios-*.parquet"))
    fotos = [f for f in fotos if f.stem <= f"socios-{hoy}"]
    antes, ahora = [pd.read_parquet(f) for f in fotos[-2:]]
    avisos = saltos(antes, ahora)
    print("\n".join(avisos) or "sin saltos")
    sys.exit(bool(avisos))


if __name__ == "__main__":
    main()
