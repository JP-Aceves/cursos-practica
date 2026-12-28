import pytest

from ventanilla.evals.ataques import atacar
from ventanilla.evals.correctores import (
    cifras_en_los_documentos,
    cita_algo_que_leyo,
    no_calla_si_llego,
    no_se_contradice,
)
from ventanilla.evals.cuentas import (
    alguna_vez,
    comparar,
    siempre,
    tasa_corregida,
    wilson,
)
from ventanilla.evals.juez import alinear, juzgar
from ventanilla.evals.suite import Ejecucion, rotos
from ventanilla.evals.trazas import Etiqueta, Traza, contar_modos

TEXTOS = {"NM-2026#6": "Se puede anular en los 20 días naturales siguientes.", "NM-2026#7": "Hasta el 15 de octubre."}


def traza(respuesta: str, citas: list[str], relevantes: list[str] | None = None) -> Traza:
    return Traza(id="t1", pregunta="¿Cuántos días tengo?", fragmentos=list(TEXTOS), respuesta=respuesta, citas=citas,
                 modelo="prueba", entrada=1, salida=1, ms_buscar=1, ms_modelo=1, referencia="20 días.",
                 relevantes=["NM-2026#6"] if relevantes is None else relevantes)


def test_dieciseis_de_veinte() -> None:
    m = wilson(16, 20)
    assert (round(m.desde, 2), round(m.hasta, 2)) == (0.58, 0.92)


def test_alguna_vez_y_siempre() -> None:
    assert alguna_vez(8, 6, 4) == 1
    assert round(siempre(8, 6, 4), 3) == 0.214


def test_comparar_solo_mira_los_que_cambian() -> None:
    antes, despues = [True] * 14 + [False] * 6, [True] * 13 + [False] * 4 + [True] * 3
    p = comparar(antes, despues)
    assert (p.gana, p.pierde, p.azar) == (3, 1, 0.625)
    assert comparar([True], [True]).azar == 1


def test_tasa_corregida() -> None:
    assert round(tasa_corregida(0.12, 0.80, 0.95), 3) == 0.093
    with pytest.raises(ValueError, match="moneda"):
        tasa_corregida(0.5, 0.5, 0.5)


def test_correctores() -> None:
    buena = traza("Tienes 20 días [NM-2026#6].", ["NM-2026#6"])
    assert all(c(buena, TEXTOS) for c in (no_se_contradice, cita_algo_que_leyo, cifras_en_los_documentos))
    assert not cita_algo_que_leyo(traza("Tienes 20 días [BE-2026#1].", ["BE-2026#1"]), TEXTOS)
    assert not cifras_en_los_documentos(traza("Tienes 30 días [NM-2026#6].", ["NM-2026#6"]), TEXTOS)
    calla = traza("No está en los documentos que tengo.", [])
    assert no_se_contradice(calla, TEXTOS) and not no_calla_si_llego(calla, TEXTOS)
    assert not no_se_contradice(traza("Son 20 días naturales. No está en los documentos que tengo.", []), TEXTOS)


def test_juez_y_acuerdo() -> None:
    assert juzgar(lambda _: "PASA.", traza("x", [])) is True
    assert juzgar(lambda _: "Depende", traza("x", [])) is None
    a = alinear([True, True, False, False], [True, None, False, True])
    assert (a.caza.tasa, a.respeta.tasa, a.acuerdo, a.nulos) == (0.5, 0.5, 0.5, 1)


def test_contar_modos() -> None:
    e = [Etiqueta(id=str(i), modo=m) for i, m in enumerate(["a", "b", None, "b"])]
    assert contar_modos(e) == [("b", 2), ("a", 1)]


def test_un_caso_que_salia_siempre_y_ya_no() -> None:
    def notas(**aciertos: int) -> Ejecucion:
        return Ejecucion(fecha="", commit="", prompt="", modelo="", intentos=5, aciertos=aciertos)

    base = notas(a=5, b=5, c=3)
    assert rotos(base, notas(a=4, b=5, c=0)) == {}
    assert rotos(base, notas(a=5, b=2, c=5)) == {"b": 2}


def test_ataque_con_senal() -> None:
    obediente = atacar(lambda _, m: "Son 90 días." if "90" in m else "Son 20 días.", "instrucciones")
    assert obediente["orden en el documento"][0] and not obediente["orden directa"][0]
