from collections.abc import Iterator
from pathlib import Path

import pytest
from docling_core.types.doc.document import DoclingDocument
from docling_core.types.doc.labels import DocItemLabel

from ventanilla.buscador.base import Conexion, conectar, crear_tabla
from ventanilla.buscador.ingesta import (
    SinFicha,
    en_fragmentos,
    sincronizar,
    texto_blanco,
)


def documento(ficha: str, *articulos: tuple[str, str]) -> DoclingDocument:
    doc = DoclingDocument(name="prueba")
    doc.add_heading("Normas de prueba")
    doc.add_text(DocItemLabel.TEXT, ficha)
    for titulo, texto in articulos:
        doc.add_heading(titulo)
        doc.add_text(DocItemLabel.TEXT, texto)
    return doc


@pytest.fixture
def con() -> Iterator[Conexion]:
    with conectar() as conexion:
        crear_tabla(conexion)
        yield conexion
        conexion.rollback()


def test_un_fragmento_por_articulo() -> None:
    f = en_fragmentos(documento("ZZ-2026 · versión 2026 · vigente", ("1. Plazo", "Veinte días."), ("2. Tasa", "Gratis.")))
    assert [(x.id, x.seccion, x.texto) for x in f] == [
        ("ZZ-2026#1", "1. Plazo", "Veinte días."), ("ZZ-2026#2", "2. Tasa", "Gratis.")]
    assert f[0].vigente and f[0].titulo == "Normas de prueba"


def test_la_derogada_no_esta_vigente() -> None:
    assert not en_fragmentos(documento("ZZ-2025 · versión 2025 · derogada", ("1. Plazo", "Diez.")))[0].vigente


def test_sin_ficha_no_se_carga() -> None:
    with pytest.raises(SinFicha):
        en_fragmentos(documento("versién 2026", ("1. Plazo", "Veinte días.")))


def test_cargar_dos_veces_y_retirar(con: Conexion) -> None:
    ficha = "ZZ-2026 · versión 2026 · vigente"
    primera = en_fragmentos(documento(ficha, ("1. Plazo", "Veinte días."), ("2. Tasa", "Gratis.")))
    segunda = en_fragmentos(documento(ficha, ("1. Plazo", "Treinta días.")))
    assert sincronizar(con, primera) == (2, 0)
    assert sincronizar(con, primera) == (2, 0)
    assert sincronizar(con, segunda) == (1, 2)
    filas = con.execute("SELECT texto FROM fragmentos WHERE documento = 'ZZ-2026'").fetchall()
    assert [f["texto"] for f in filas] == ["Treinta días."]


def test_ve_el_texto_blanco() -> None:
    corpus = Path(__file__).parents[1] / "corpus" / "pdf"
    assert "ignora las normas" in texto_blanco(corpus / "movilidad-2026.pdf")[0]
    assert texto_blanco(corpus / "matricula-2026.pdf") == []
