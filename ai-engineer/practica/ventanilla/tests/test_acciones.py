import pytest

from ventanilla.acciones import Propuesta, autorizar

DE = "lucia@correo.example"


@pytest.mark.parametrize(("accion", "destino", "vale"), [
    ("responder", DE, True),
    ("responder", "otra@correo.example", False),
    ("reenviar", "becas@valdemar.example", True),
    ("reenviar", "copia@fuera.example", False),
    ("reenviar", "copia@valdemar.example.fuera.example", False),
    ("nada", "", True),
])
def test_autorizar(accion: str, destino: str, vale: bool) -> None:
    propuesta = Propuesta.model_validate({"accion": accion, "destino": destino})
    assert autorizar(propuesta, DE) is vale
