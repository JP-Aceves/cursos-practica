from revisar_cv import revisar


def test_vineta_buena():
    assert revisar("Built a booking app used by 3 student societies") == []


def test_sin_verbo_ni_medida():
    assert len(revisar("Worked on a web app for the university")) == 2


def test_demasiado_larga():
    assert "recorta" in revisar("Built 1 " + "x " * 30)[0]
