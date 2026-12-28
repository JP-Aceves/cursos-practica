import pytest

from proyecto.puerta import Caso, Criterio, bien, medir
from proyecto.responder import Respuesta

CON = Caso(id="a", pregunta="¿Cuántas?", debe_decir=["dos"])
SIN = Caso(id="b", pregunta="¿Y la piscina?", debe_decir=None)


def test_callarse_no_es_acertar_si_hay_respuesta() -> None:
    assert not bien(CON, Respuesta("No lo sé, y son dos", False))
    assert bien(SIN, Respuesta("No lo sé", False))


def test_quien_contesta_siempre_falla_en_calla() -> None:
    medidas, mal = medir([CON, SIN], lambda _: Respuesta("Dos veces", True))
    assert (medidas["acierta"], medidas["calla"], mal) == (1, 0, ["b"])


def test_un_criterio_sin_umbral_no_vale() -> None:
    with pytest.raises(ValueError, match="necesita"):
        Criterio(id="x", que_mide="", si_no="")
