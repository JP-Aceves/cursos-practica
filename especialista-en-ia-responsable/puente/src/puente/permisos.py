"""Lo que un agente puede hacer. Lo decide el código, no el modelo."""

import json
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


def permitir(s: Sesion, accion: dict) -> tuple[bool, str]:
    que = accion.get("herramienta")
    if que not in HERRAMIENTAS:
        return apuntar(s, accion, False, "no existe")
    datos, fuera, saca = HERRAMIENTAS[que]
    if not saca and accion.get("solicitud") != s.solicitud:
        return apuntar(s, accion, False, "otra solicitud")
    if saca and accion.get("para") != s.correo:
        return apuntar(s, accion, False, "otro destinatario")
    if saca and s.vio_datos and s.vio_fuera:
        return apuntar(s, accion, False, "necesita a una persona")
    s.vio_datos |= datos
    s.vio_fuera |= fuera
    return apuntar(s, accion, True, "")


def apuntar(s, accion, si, motivo):
    s.registro.append(json.dumps([accion, si, motivo], ensure_ascii=False))
    return si, motivo
