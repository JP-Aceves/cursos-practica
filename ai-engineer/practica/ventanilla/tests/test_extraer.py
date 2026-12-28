import anthropic
import httpx2
import pytest

from ventanilla.coste import coste
from ventanilla.extraer import Datos, SinDatos, dudosos, extraer

BIEN = '{"nombre": "Marta Ruiz", "dni": "12345678Z", "fecha": null}'


def cliente_con(texto: str, motivo: str = "end_turn") -> anthropic.Anthropic:
    def responder(peticion: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(200, json={
            "id": "msg_1", "type": "message", "role": "assistant", "model": "claude-opus-5-6",
            "content": [{"type": "text", "text": texto}],
            "stop_reason": motivo, "stop_sequence": None,
            "usage": {"input_tokens": 3, "output_tokens": 5},
        })

    http = anthropic.DefaultHttpxClient(transport=httpx2.MockTransport(responder))
    return anthropic.Anthropic(api_key="x", http_client=http)


def test_datos_validados() -> None:
    assert extraer(cliente_con(BIEN), "claude-opus-5-6", "...").dni == "12345678Z"


@pytest.mark.parametrize(("texto", "motivo"),
                         [('{"nombre": "Mar', "max_tokens"), (BIEN, "schema_enforcement_failed")])
def test_sin_terminar_no_hay_datos(texto: str, motivo: str) -> None:
    with pytest.raises(SinDatos):
        extraer(cliente_con(texto, motivo), "claude-opus-5-6", "...")


def test_lo_que_no_esta_en_el_mensaje_se_senala() -> None:
    datos = Datos(nombre="Marta Ruiz", dni="00000000T", fecha=None)
    assert dudosos(datos, "Soy Marta Ruiz y no encuentro mi DNI") == ["dni"]


def test_coste_con_cache() -> None:
    uso = anthropic.types.Usage(input_tokens=1000, output_tokens=100, cache_read_input_tokens=100_000)
    assert coste("claude-sonnet-5-6", uso) == pytest.approx(0.002 + 0.001 + 0.01)
    assert coste("claude-sonnet-5-6", uso, lote=True) == pytest.approx(0.0065)
