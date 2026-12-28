"""Cambiar qué modelo trabaja. `subir 7` lo pone; `volver` recupera el anterior."""

import sys

from mlflow import MlflowClient

from compas.puerta import en_produccion
from compas.registro import NOMBRE


def main() -> None:
    c, orden = MlflowClient(), sys.argv[1]
    actual = en_produccion(c)
    if orden == "volver":
        nueva = c.get_model_version_by_alias(NOMBRE, "anterior").version
    else:
        nueva = sys.argv[2]
        if c.get_model_version(NOMBRE, nueva).tags.get("puerta") != "pasa":
            sys.exit(f"la versión {nueva} no ha pasado la puerta")
    if actual and actual != nueva:
        c.set_registered_model_alias(NOMBRE, "anterior", actual)
    c.set_registered_model_alias(NOMBRE, "produccion", nueva)
    print(f"produccion: {actual} -> {nueva}")


if __name__ == "__main__":
    main()
