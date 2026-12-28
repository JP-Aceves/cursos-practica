from ventanilla.buscador.base import Fragmento
from ventanilla.buscador.medir import inverso, precision, recall
from ventanilla.buscador.responder import Cita, Contestacion, problemas

F = Fragmento(id="NM-2026#6", documento="NM-2026", titulo="Matrícula", version="2026", vigente=True,
              seccion="Artículo 6", texto="Se puede anular en los 20 días naturales siguientes.")


def test_medidas_del_ejemplo() -> None:
    devueltos, buenos = list("abcdefghij"), ["a", "c", "i", "j"]
    assert precision(buenos, devueltos, 5) == 0.4
    assert recall(buenos, devueltos, 5) == 0.5
    assert inverso(buenos, devueltos) == 1


def test_una_cita_que_existe_pasa() -> None:
    assert problemas(Contestacion("Tienes 20 días.", [Cita(F.id, "en los 20 días naturales")]), [F]) == []


def test_una_cita_inventada_no_pasa() -> None:
    assert problemas(Contestacion("Tienes 20 días.", [Cita(F.id, "en los 20 días hábiles")]), [F])


def test_una_cifra_que_no_esta_en_la_cita_no_pasa() -> None:
    assert problemas(Contestacion("Tienes 30 días.", [Cita(F.id, "en los 20 días naturales")]), [F]) == ["cifras sin cita: 30"]


def test_callarse_no_es_un_problema() -> None:
    assert problemas(Contestacion("No está en los documentos que tengo.", []), [F]) == []
