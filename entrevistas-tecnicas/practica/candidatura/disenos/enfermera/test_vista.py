from vista import copiar_de_noche, crear, ver


def caido(*_):
    raise ConnectionError


def test_junta_medicacion_y_alergias():
    db = crear()
    copiar_de_noche(db, {"planta": lambda: [("p1", "ibuprofeno")],
                         "urgencias": lambda: [("p1", "omeprazol"), ("p2", "x")]}, "2027-01-11")
    v = ver(db, {"planta": lambda p: ["penicilina"]}, "p1")
    assert [m[0] for m in v["medicacion"]] == ["ibuprofeno", "omeprazol"]
    assert v["alergias"] == ["penicilina"]


def test_una_fuente_caida_conserva_la_copia_de_ayer():
    db = crear()
    copiar_de_noche(db, {"planta": lambda: [("p1", "ibuprofeno")]}, "2027-01-10")
    assert copiar_de_noche(db, {"planta": caido}, "2027-01-11") == ["planta"]
    assert ver(db, {}, "p1")["medicacion"] == [("ibuprofeno", "planta", "2027-01-10")]


def test_nunca_dice_sin_alergias_si_alguien_no_contesta():
    v = ver(crear(), {"planta": caido}, "p1")
    assert v["alergias"] == [] and v["sin_respuesta"] == ["planta"]
