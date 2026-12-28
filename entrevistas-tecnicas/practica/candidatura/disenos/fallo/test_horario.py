from horario import abierta, leer

TEXTO = """
lunes 9-14 16-20
sábado 10-13
"""


def test_abre_el_lunes_por_la_tarde():
    assert abierta(leer(TEXTO), "lunes", 17)


def test_el_domingo_no_abre():
    assert not abierta(leer(TEXTO), "domingo", 11)
