from banco import avisos, huecos, leer

BUENA = "# x\ntemas: fallo, aprender\nS: I built an app.\nT: I had to fix it.\nA: I called them and I wrote a test for that bug.\nR: It worked.\n"


def test_lee_temas_y_partes():
    h = leer(BUENA)
    assert h["temas"] == ["fallo", "aprender"] and set(h["partes"]) == set("STAR")


def test_avisa_de_we_y_de_lo_que_falta():
    h = leer("# x\ntemas: equipo\nS: Team.\nA: We did it and we won, I think so.\n")
    assert "falta el resultado" in avisos(h) and "falta la tarea" in avisos(h)
    assert "la acción dice «we» más que «I»" in avisos(h)


def test_avisa_si_dura_demasiado():
    h = leer("# x\ntemas: equipo\nS: a\nT: b\nA: " + "I did " * 200 + "\nR: c\n")
    assert any(a.startswith("dura") for a in avisos(h))


def test_huecos():
    assert huecos([leer(BUENA)]) == ["equipo", "conflicto", "iniciativa", "ambiguedad"]
