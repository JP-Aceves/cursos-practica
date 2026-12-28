import pytest
from ofertas import Oferta, comparar
from rubrica import leer, punto_debil

CSV = "fecha,tipo,comunicacion,problema,codigo,pruebas\n"


def test_manda_lo_reciente():
    filas = leer((CSV + "a,x,1,4,4,4\nb,x,4,4,4,2\nc,x,4,4,4,2\nd,x,4,4,4,2\n").splitlines())
    assert punto_debil(filas) == "pruebas"


def test_nota_fuera_de_escala():
    with pytest.raises(ValueError):
        leer((CSV + "a,x,5,4,4,4\n").splitlines())


def test_el_total_no_decide():
    a = Oferta("a", "EUR", 6, 1200)
    b = Oferta("b", "EUR", 3, 2600, unico=900, alquiler_mes=1500)
    assert comparar([a, b])[0].nombre == "b"
    b.alquiler_mes = 1800
    assert comparar([a, b])[0].nombre == "a"


def test_no_mezcla_monedas():
    with pytest.raises(ValueError):
        comparar([Oferta("a", "EUR", 1, 1), Oferta("b", "GBP", 1, 1)])
