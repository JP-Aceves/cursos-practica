"""El prompt que clasifica los mensajes de la secretaría."""

from collections.abc import Sequence
from typing import NamedTuple

VERSION = "triaje-3"


class Ejemplo(NamedTuple):
    mensaje: str
    tema: str


EJEMPLOS = (
    Ejemplo("Me han cobrado dos veces la matrícula", "matricula"),
    Ejemplo("Quiero cambiar de grupo en Química", "matricula"),
    Ejemplo("En casa no llegamos a fin de mes, ¿hay alguna ayuda económica?", "becas"),
    Ejemplo("Acabé la carrera y necesito un papel que lo diga", "titulos"),
    Ejemplo("¿Hay taquillas en la biblioteca?", "otro"),
)

INSTRUCCIONES = """Clasificas los mensajes que recibe la secretaría de una universidad.

<instrucciones>
Elige un tema:
- matricula: altas, bajas, cambios de grupo y pagos de la matrícula.
- becas: solicitudes, pagos y recursos de becas y ayudas.
- titulos: títulos, certificados y expediente.
- otro: todo lo demás.
Si el mensaje toca dos temas, elige el que tenga un plazo, porque esa cola se atiende antes.
Marca urgente solo si el mensaje dice que el plazo acaba hoy o mañana.
</instrucciones>"""


def construir_triaje(mensaje: str, ejemplos: Sequence[Ejemplo] = EJEMPLOS) -> tuple[str, str]:
    """Devuelve las instrucciones, siempre iguales, y el turno del usuario, que cambia."""
    bloques = "\n".join(f"<ejemplo><mensaje>{e.mensaje}</mensaje><tema>{e.tema}</tema></ejemplo>"
                        for e in ejemplos)
    sistema = f"{INSTRUCCIONES}\n\n<ejemplos>\n{bloques}\n</ejemplos>" if ejemplos else INSTRUCCIONES
    return sistema, f"<mensaje>{mensaje}</mensaje>"
