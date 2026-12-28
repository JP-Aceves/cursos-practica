"""Los ajustes de params.yaml. La fecha y las carpetas las puede poner quien nos lanza."""

import os
from pathlib import Path

import yaml


def leer() -> dict:
    p = yaml.safe_load(Path("params.yaml").read_text())
    p["datos"]["hoy"] = os.environ.get("COMPAS_HOY", p["datos"]["hoy"])
    return p


def crudo() -> Path:
    return Path(os.environ.get("COMPAS_CRUDO", "datos/crudo"))


def listo() -> Path:
    return Path(os.environ.get("COMPAS_LISTO", "datos/listo"))


def salida() -> Path:
    return Path(os.environ.get("COMPAS_SALIDA", "salida"))
