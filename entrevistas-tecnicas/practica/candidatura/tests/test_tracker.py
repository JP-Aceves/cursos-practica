from datetime import date
from pathlib import Path

from tracker import Candidatura, huecos_en_google, leer, seguimiento

HOY = date(2026, 12, 22)


def google(dia: date) -> Candidatura:
    return Candidatura("Google", "SWE Intern", dia)


def test_avisa_cuando_pasa_el_plazo():
    c = Candidatura("Palantir", "FDSE", date(2026, 12, 8))
    assert seguimiento(c, HOY) == "Palantir · FDSE: 14 días sin noticias"


def test_calla_si_ya_hay_llamada():
    c = Candidatura("Stripe", "SWE", date(2026, 11, 1), fase="llamada")
    assert seguimiento(c, HOY) is None


def test_tres_recientes_no_dejan_huecos():
    assert huecos_en_google([google(date(2026, 12, 12))] * 3, HOY) == 0


def test_a_los_treinta_dias_vuelve_el_hueco():
    assert huecos_en_google([google(date(2026, 11, 22))], HOY) == 3


def test_lee_el_csv(tmp_path: Path):
    ruta = tmp_path / "c.csv"
    ruta.write_text("empresa,puesto,enviada,fase\nRevolut,SWE,2026-11-20,enviada\n")
    assert leer(ruta)[0].enviada == date(2026, 11, 20)
