"""Lo mínimo que funciona: reglas, sin modelo. Es tu punto de partida y lo que tu IA tiene que superar."""

from typing import NamedTuple


class Respuesta(NamedTuple):
    texto: str
    sabe: bool


REGLAS = (
    (("reservado", "reserva"), "No se puede renovar: lo espera otra persona. Norma 4."),
    (("cuántas veces",), "Dos veces como mucho. Norma 3."),
    (("renovar", "renuevo"), "Sí, quince días más, si nadie lo ha reservado. Norma 2."),
)


def responder(pregunta: str) -> Respuesta:
    for palabras, texto in REGLAS:
        if any(p in pregunta.lower() for p in palabras):
            return Respuesta(texto, True)
    return Respuesta("No lo sé. Pregunta en el mostrador.", False)
