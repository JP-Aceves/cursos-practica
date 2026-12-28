"""Token bucket por usuario, con un almacén que se puede cambiar y que puede caer."""

import time
from dataclasses import dataclass
from typing import Protocol


class AlmacenCaido(Exception):
    """El almacén compartido no contesta."""


class Almacen(Protocol):
    def leer(self, usuario: str) -> tuple[float, float] | None: ...
    def guardar(self, usuario: str, fichas: float, momento: float) -> None: ...


class EnMemoria:
    def __init__(self) -> None:
        self.datos: dict[str, tuple[float, float]] = {}

    def leer(self, usuario: str) -> tuple[float, float] | None:
        return self.datos.get(usuario)

    def guardar(self, usuario: str, fichas: float, momento: float) -> None:
        self.datos[usuario] = (fichas, momento)


@dataclass
class Respuesta:
    pasa: bool
    espera: float = 0.0  # segundos hasta la siguiente ficha


class Limitador:
    def __init__(self, almacen: Almacen, capacidad: int, ritmo: float,
                 si_cae_pasa: bool = True) -> None:
        self.almacen = almacen
        self.capacidad = capacidad
        self.ritmo = ritmo  # fichas por segundo
        self.si_cae_pasa = si_cae_pasa

    def pedir(self, usuario: str, ahora: float | None = None) -> Respuesta:
        ahora = time.time() if ahora is None else ahora
        try:
            fichas, antes = self.almacen.leer(usuario) or (self.capacidad, ahora)
            fichas = min(self.capacidad, fichas + (ahora - antes) * self.ritmo)
            pasa = fichas >= 1
            fichas -= pasa
            self.almacen.guardar(usuario, fichas, ahora)
        except AlmacenCaido:
            return Respuesta(self.si_cae_pasa)
        return Respuesta(pasa, 0.0 if pasa else (1 - fichas) / self.ritmo)
