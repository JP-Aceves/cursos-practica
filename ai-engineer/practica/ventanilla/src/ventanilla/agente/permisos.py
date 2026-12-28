"""El permiso de una persona vale para una acción exacta, una vez."""

import json
from collections.abc import Callable, Collection
from pathlib import Path
from typing import Any

from ventanilla.agente.herramientas import Despachador, Resultado

Preguntar = Callable[[str, dict[str, Any]], bool]


def con_permiso(ejecutar: Despachador, peligrosas: Collection[str], preguntar: Preguntar) -> Despachador:
    """Envuelve el despachador. Lo que enseña a la persona es lo mismo que se ejecuta."""

    def nuevo(nombre: str, args: dict[str, Any], llamada: str) -> Resultado:
        if nombre in peligrosas and not preguntar(nombre, args):
            return Resultado("La persona no lo ha permitido. No se puede repetir.", True)
        return ejecutar(nombre, args, llamada)

    return nuevo


def preguntar_en_terminal(nombre: str, args: dict[str, Any]) -> bool:
    print(f"El asistente quiere hacer esto:\n  {nombre} {json.dumps(args, ensure_ascii=False)}")
    return input("¿Lo permites? Escribe sí o no: ").strip().lower() == "sí"


def ruta_segura(raiz: Path, relativa: str) -> Path:
    """Una ruta dentro de la carpeta, también después de seguir enlaces."""
    raiz = raiz.resolve()
    ruta = (raiz / relativa).resolve()
    if not ruta.is_relative_to(raiz):
        raise PermissionError(f"{relativa} queda fuera de la carpeta permitida.")
    return ruta
