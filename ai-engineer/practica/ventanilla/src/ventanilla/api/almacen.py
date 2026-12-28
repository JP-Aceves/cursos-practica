"""Lo que hay que recordar entre peticiones. Aquí en memoria: se pierde al reiniciar y no se comparte."""

from collections import defaultdict
from collections.abc import Callable
from datetime import date
from typing import Literal

from pydantic import BaseModel

Estado = Literal["en marcha", "listo", "fallido"]


class Turno(BaseModel):
    pregunta: str
    respuesta: str
    completa: bool


class Informe(BaseModel):
    id: str
    usuario: str
    tema: str
    estado: Estado
    texto: str = ""


class Almacen:
    def __init__(self) -> None:
        self.conversaciones: dict[tuple[str, str], list[Turno]] = defaultdict(list)
        self.gasto: dict[tuple[str, date], float] = defaultdict(float)
        self.informes: dict[str, Informe] = {}
        self.avisos: set[str] = set()

    def apuntar(self, usuario: str) -> Callable[[float], None]:
        def sumar(dolares: float) -> None:
            self.gasto[usuario, date.today()] += dolares
        return sumar

    def gastado_hoy(self, usuario: str) -> float:
        return self.gasto.get((usuario, date.today()), 0.0)

    def turnos(self, usuario: str, conversacion: str) -> list[Turno] | None:
        """Se busca por las dos cosas: con el id de otra persona no hay nada."""
        return self.conversaciones.get((usuario, conversacion))

    def informe(self, usuario: str, id: str) -> Informe | None:
        i = self.informes.get(id)
        return i if i and i.usuario == usuario else None
