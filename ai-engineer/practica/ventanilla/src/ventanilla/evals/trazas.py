"""Una traza: todo lo que pasó en una pregunta. Y las etiquetas que pone una persona."""

import json
from collections import Counter
from collections.abc import Iterable
from pathlib import Path

from pydantic import BaseModel


class Traza(BaseModel):
    id: str
    pregunta: str
    fragmentos: list[str]
    respuesta: str
    citas: list[str]
    modelo: str
    entrada: int
    salida: int
    ms_buscar: int
    ms_modelo: int
    referencia: str
    relevantes: list[str]


class Etiqueta(BaseModel):
    id: str
    modo: str | None
    nota: str = ""


def leer[T: BaseModel](ruta: Path, clase: type[T]) -> list[T]:
    return [clase.model_validate(json.loads(linea)) for linea in ruta.read_text().splitlines()]


def contar_modos(etiquetas: Iterable[Etiqueta]) -> list[tuple[str, int]]:
    """Del fallo más frecuente al menos. Las trazas buenas no cuentan."""
    return Counter(e.modo for e in etiquetas if e.modo).most_common()
