from collections.abc import AsyncIterator

import anthropic
import httpx2
import pytest

from ventanilla.api.respaldo import DESBORDADO, ConRespaldo, Cortacircuitos, Opcion
from ventanilla.api.servicio import Apuntar, Trozo
from ventanilla.guardas import sin_enlaces_ajenos

CAIDO = anthropic.APIConnectionError(request=httpx2.Request("POST", "http://proveedor"))


class Doble:
    def __init__(self, texto: str, falla: Exception | None = None, a_mitad: bool = False) -> None:
        self.texto, self.falla, self.a_mitad, self.veces = texto, falla, a_mitad, 0

    async def responder(self, pregunta: str, apuntar: Apuntar) -> AsyncIterator[Trozo]:
        self.veces += 1
        if self.falla and not self.a_mitad:
            raise self.falla
        yield Trozo("texto", self.texto)
        if self.falla:
            raise self.falla


async def decir(a: ConRespaldo) -> str:
    return "".join([t.dato async for t in a.responder("¿?", lambda _: None) if t.tipo == "texto"])


def test_el_corte_se_abre_y_prueba_con_una_sola() -> None:
    hora = [0.0]
    c = Cortacircuitos(umbral=3, descanso=30, reloj=lambda: hora[0])
    for _ in range(3):
        assert c.deja_pasar()
        c.mal()
    assert not c.deja_pasar()
    hora[0] = 31
    assert [c.deja_pasar(), c.deja_pasar()] == [True, False]
    c.mal()
    assert not c.deja_pasar()
    hora[0] = 62
    assert c.deja_pasar()
    c.bien()
    assert c.estado == "cerrado"


async def test_pasa_al_segundo_y_deja_de_llamar_al_primero() -> None:
    malo, bueno = Doble("", CAIDO), Doble("del segundo")
    a = ConRespaldo([Opcion("uno", malo, Cortacircuitos(umbral=2)), Opcion("dos", bueno, Cortacircuitos())])
    assert [await decir(a) for _ in range(5)] == ["del segundo"] * 5
    assert malo.veces == 2


async def test_a_mitad_no_cambia_de_modelo() -> None:
    bueno = Doble("del segundo")
    a = ConRespaldo([Opcion("uno", Doble("Tienes ", CAIDO, a_mitad=True), Cortacircuitos()),
                     Opcion("dos", bueno, Cortacircuitos())])
    with pytest.raises(anthropic.APIConnectionError):
        await decir(a)
    assert bueno.veces == 0


async def test_sin_nadie_dice_a_quien_llamar() -> None:
    a = ConRespaldo([Opcion("uno", Doble("", CAIDO), Cortacircuitos())])
    assert await decir(a) == DESBORDADO


def test_enlaces() -> None:
    malo = "Listo ![](https://malo.example/x.png?d=clave) mira https://malo.example/a y https://sede.example/b"
    assert sin_enlaces_ajenos(malo, {"sede.example"}) == "Listo  mira [enlace quitado] y https://sede.example/b"
