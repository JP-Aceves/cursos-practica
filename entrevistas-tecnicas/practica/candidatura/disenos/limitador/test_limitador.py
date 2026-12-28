import pytest

from limitador import AlmacenCaido, EnMemoria, Limitador


class Caido:
    def leer(self, usuario):
        raise AlmacenCaido

    def guardar(self, usuario, fichas, momento):
        raise AlmacenCaido


@pytest.fixture
def limitador():
    return Limitador(EnMemoria(), capacidad=3, ritmo=0.5)


def test_deja_una_rafaga_y_corta(limitador):
    assert [limitador.pedir("ana", 0).pasa for _ in range(4)] == [True, True, True, False]


def test_dice_cuanto_esperar(limitador):
    for _ in range(3):
        limitador.pedir("ana", 0)
    assert limitador.pedir("ana", 0).espera == 2.0
    assert limitador.pedir("ana", 2).pasa


def test_no_acumula_mas_que_la_capacidad(limitador):
    limitador.pedir("ana", 0)
    assert sum(limitador.pedir("ana", 1000).pasa for _ in range(10)) == 3


def test_cada_usuario_tiene_su_cubo(limitador):
    for _ in range(4):
        limitador.pedir("ana", 0)
    assert limitador.pedir("luis", 0).pasa


@pytest.mark.parametrize("abierto", [True, False])
def test_si_el_almacen_cae(abierto):
    assert Limitador(Caido(), 3, 1, si_cae_pasa=abierto).pedir("ana").pasa is abierto
