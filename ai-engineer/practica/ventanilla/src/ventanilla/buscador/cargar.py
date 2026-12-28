"""uv run python -m ventanilla.buscador.cargar corpus/pdf"""

import logging
import sys
from pathlib import Path

from ventanilla.buscador.base import conectar, crear_tabla
from ventanilla.buscador.ingesta import SinFicha, lector, leer_pdf, sincronizar
from ventanilla.buscador.significado import crear_vectores


def main(carpeta: Path) -> int:
    logging.basicConfig(level=logging.WARNING, format="aviso: %(message)s")
    conversor, fallos = lector(), 0
    with conectar() as con:
        crear_tabla(con)
        for ruta in sorted(carpeta.glob("*.pdf")):
            try:
                guardados, borrados = sincronizar(con, leer_pdf(conversor, ruta))
                print(f"{ruta.name:<26} {guardados:>3} fragmentos, {borrados} retirados")
            except SinFicha as e:
                fallos += 1
                print(f"{ruta.name:<26} NO SE CARGA: no encuentro la ficha ({e})")
        print(f"vectores nuevos: {crear_vectores(con)}")
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1])))
