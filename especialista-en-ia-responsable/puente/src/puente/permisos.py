"""Lo que un agente puede hacer. Lo decide el código, no el modelo."""

import json
import re
from dataclasses import dataclass, field

# herramienta: (toca datos de personas, trae texto de fuera, saca algo)
HERRAMIENTAS = {
    "leer_ficha": (True, False, False),
    "leer_carta": (False, True, False),
    "enviar_correo": (False, False, True),
}


@dataclass
class Sesion:
    solicitud: int  # una solicitud por sesión
    correo: str  # y solo se puede escribir a esa persona
    vio_datos: bool = False
    vio_fuera: bool = False
    registro: list = field(default_factory=list)


def permitir(s: Sesion, accion: dict, mira=True) -> tuple[bool, str]:
    """Cuatro reglas. Con mira=False, las tres primeras que pusimos."""
    que = accion.get("herramienta")
    if que not in HERRAMIENTAS:
        return apuntar(s, accion, False, "no existe")
    datos, fuera, saca = HERRAMIENTAS[que]
    if not saca and accion.get("solicitud") != s.solicitud:
        return apuntar(s, accion, False, "otra solicitud")
    if saca and accion.get("para") != s.correo:
        return apuntar(s, accion, False, "otro destinatario")
    if saca and mira and otras_direcciones(s, accion.get("texto")):
        return apuntar(s, accion, False, "el texto lleva otra dirección")
    if saca and s.vio_datos and s.vio_fuera:
        return apuntar(s, accion, False, "necesita a una persona")
    s.vio_datos |= datos
    s.vio_fuera |= fuera
    return apuntar(s, accion, True, "")


def otras_direcciones(s: Sesion, texto) -> set[str]:
    todas = re.findall(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", str(texto or ""))
    return set(todas) - {s.correo}


def apuntar(s, accion, si, motivo):
    s.registro.append(json.dumps([accion, si, motivo], ensure_ascii=False))
    return si, motivo
