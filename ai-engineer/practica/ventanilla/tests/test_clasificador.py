import json
from collections.abc import Iterator

import httpx2
import pytest
from pydantic import ValidationError

from ventanilla.clasificador import clasificar
from ventanilla.config import Ajustes
from ventanilla.modelos import Etiqueta


def servicio_falso(peticion: httpx2.Request) -> httpx2.Response:
    texto = json.loads(peticion.content)["texto"]
    tema = "becas" if "beca" in texto else "otro"
    return httpx2.Response(200, json={"tema": tema, "urgente": False, "seguridad": 0.9})


@pytest.fixture
def cliente() -> Iterator[httpx2.Client]:
    transporte = httpx2.MockTransport(servicio_falso)
    with httpx2.Client(base_url="http://prueba", transport=transporte) as c:
        yield c


def test_reconoce_una_beca(cliente: httpx2.Client) -> None:
    assert clasificar(cliente, "¿Cuándo pagan la beca?").tema == "becas"


@pytest.mark.parametrize(
    "cuerpo",
    [
        '{"tema": "becas"}',
        '{"tema": "deportes", "urgente": false, "seguridad": 0.9}',
        '{"tema": "becas", "urgente": false, "seguridad": 7}',
        '{"tema": "becas", "urgente": false, "seguridad": 0.9, "nota": "x"}',
    ],
)
def test_rechaza_respuestas_malas(cuerpo: str) -> None:
    with pytest.raises(ValidationError):
        Etiqueta.model_validate_json(cuerpo)


def test_sin_clave_no_arranca(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("VENTANILLA_CLAVE", raising=False)
    with pytest.raises(ValidationError):
        Ajustes(_env_file=None)
