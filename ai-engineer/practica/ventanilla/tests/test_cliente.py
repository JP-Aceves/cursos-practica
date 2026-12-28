import anthropic
import httpx2
import pytest

from ventanilla.cliente import preguntar_claude


def cliente_con(motivo: str) -> anthropic.Anthropic:
    def responder(peticion: httpx2.Request) -> httpx2.Response:
        return httpx2.Response(200, headers={"request-id": "req_1"}, json={
            "id": "msg_1", "type": "message", "role": "assistant", "model": "claude-opus-5-6",
            "content": [{"type": "thinking", "thinking": "", "signature": "x"},
                        {"type": "text", "text": "Hola"}],
            "stop_reason": motivo, "stop_sequence": None,
            "usage": {"input_tokens": 3, "output_tokens": 5},
        })

    http = anthropic.DefaultHttpxClient(transport=httpx2.MockTransport(responder))
    return anthropic.Anthropic(api_key="x", http_client=http)


@pytest.mark.parametrize(("motivo", "completa"),
                         [("end_turn", True), ("max_tokens", False), ("refusal", False)])
def test_solo_vale_si_termino(motivo: str, completa: bool) -> None:
    r = preguntar_claude(cliente_con(motivo), "claude-opus-5-6", "", "Hola")
    assert (r.texto, r.completa, r.peticion) == ("Hola", completa, "req_1")
