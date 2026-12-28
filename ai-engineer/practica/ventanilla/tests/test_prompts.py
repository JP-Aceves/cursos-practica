from ventanilla.prompts.triaje import EJEMPLOS, construir_triaje


def test_lo_fijo_no_cambia_con_el_mensaje() -> None:
    assert construir_triaje("uno")[0] == construir_triaje("otro distinto")[0]


def test_el_mensaje_va_en_el_turno_del_usuario() -> None:
    sistema, turno = construir_triaje("Mi número es 4321")
    assert "4321" in turno
    assert "4321" not in sistema


def test_los_ejemplos_cubren_todos_los_temas() -> None:
    assert {e.tema for e in EJEMPLOS} == {"matricula", "becas", "titulos", "otro"}
