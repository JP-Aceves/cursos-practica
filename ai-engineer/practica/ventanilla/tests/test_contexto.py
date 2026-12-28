import pytest

from ventanilla.contexto import Documento, elegir
from ventanilla.modelos import Etiqueta
from ventanilla.respuesta import puerta


def test_no_se_pasa_y_dice_lo_que_deja_fuera() -> None:
    docs = [Documento("normativa", "a" * 50), Documento("guía", "b" * 80), Documento("aviso", "c" * 20)]
    dentro, fuera = elegir(docs, 100, contar=len)
    assert [d.nombre for d in dentro] == ["normativa", "aviso"]
    assert fuera == ["guía"]


@pytest.mark.parametrize(("tema", "urgente", "seguridad", "pasa"), [
    ("becas", False, 0.9, True), ("becas", True, 0.9, False),
    ("becas", False, 0.5, False), ("otro", False, 0.9, False),
])
def test_puerta(tema: str, urgente: bool, seguridad: float, pasa: bool) -> None:
    e = Etiqueta.model_validate({"tema": tema, "urgente": urgente, "seguridad": seguridad})
    assert puerta(e) is pasa
