"""Del PDF al fragmento: lee con Docling, corta por artículos y sincroniza la tabla."""

import logging
import re
from ctypes import c_uint
from pathlib import Path

import pypdfium2 as pdfium  # type: ignore[import-untyped]
import pypdfium2.raw as crudo  # type: ignore[import-untyped]
from docling.datamodel.base_models import InputFormat
from docling.datamodel.pipeline_options import (
    PdfPipelineOptions,
    TesseractCliOcrOptions,
)
from docling.document_converter import DocumentConverter, PdfFormatOption
from docling_core.types.doc.document import DoclingDocument
from docling_core.types.doc.items.table.table import TableItem
from docling_core.types.doc.items.text import SectionHeaderItem, TextItem

from ventanilla.buscador.base import Conexion, Fragmento, cargar

aviso = logging.getLogger(__name__)
FICHA = re.compile(
    r"^(?P<documento>[A-Z]{2}-\d+) \W versión (?P<version>\d{4}) \W (?P<estado>.+)$"
)


class SinFicha(ValueError):
    """El documento no dice qué es ni de qué versión: no se carga."""


def lector() -> DocumentConverter:
    opciones = PdfPipelineOptions(
        do_ocr=True, ocr_options=TesseractCliOcrOptions(lang=["spa"])
    )
    return DocumentConverter(
        format_options={InputFormat.PDF: PdfFormatOption(pipeline_options=opciones)}
    )


def leer_pdf(conversor: DocumentConverter, ruta: Path) -> list[Fragmento]:
    fragmentos = en_fragmentos(conversor.convert(ruta).document)
    for oculto in texto_blanco(ruta):
        aviso.warning("%s: texto en blanco, fuera: %s", ruta.name, oculto[:80])
        for f in fragmentos:
            f.texto = f.texto.replace(oculto, "").strip()
    return fragmentos


def en_fragmentos(doc: DoclingDocument) -> list[Fragmento]:
    """Un fragmento por artículo, con su título, su versión y su página."""
    titulo, ficha = "", None
    fragmentos: list[Fragmento] = []
    for pieza, _ in doc.iterate_items():
        if isinstance(pieza, SectionHeaderItem):
            if not titulo:
                titulo = pieza.text
            elif ficha is None:
                raise SinFicha(titulo)
            else:
                fragmentos.append(
                    Fragmento(
                        id=f"{ficha['documento']}#{len(fragmentos) + 1}",
                        documento=ficha["documento"],
                        titulo=titulo,
                        version=ficha["version"],
                        vigente=ficha["estado"] == "vigente",
                        seccion=pieza.text,
                        pagina=pieza.prov[0].page_no if pieza.prov else None,
                        texto="",
                    )
                )
        elif isinstance(pieza, TextItem | TableItem):
            texto = (
                pieza.export_to_markdown(doc)
                if isinstance(pieza, TableItem)
                else pieza.text
            )
            if fragmentos:
                fragmentos[-1].texto = f"{fragmentos[-1].texto}\n{texto}".strip()
            elif encontrada := FICHA.match(texto):
                ficha = encontrada
    if not fragmentos:
        raise SinFicha(titulo or "sin título")
    return fragmentos


def sincronizar(con: Conexion, fragmentos: list[Fragmento]) -> tuple[int, int]:
    """Deja la tabla como dice el documento. Lo que cambia se borra y entra sin vector, para volver a calcularlo."""
    documentos = {f.documento for f in fragmentos}
    if len(documentos) != 1:
        raise ValueError("un documento cada vez")
    with con.transaction():
        borrados = con.execute(
            """DELETE FROM fragmentos AS f WHERE documento = %s AND NOT EXISTS (
                   SELECT FROM unnest(%s::text[], %s::text[]) AS n(id, texto) WHERE n.id = f.id AND n.texto = f.texto)""",
            (documentos.pop(), [f.id for f in fragmentos], [f.texto for f in fragmentos])).rowcount
        return cargar(con, fragmentos), borrados


def texto_blanco(ruta: Path) -> list[str]:
    """Texto que el lector no ve porque está escrito en blanco."""
    encontrados = []
    with pdfium.PdfDocument(ruta) as pdf:
        for pagina in pdf:
            letras = pagina.get_textpage()
            for objeto in pagina.get_objects(filter=[crudo.FPDF_PAGEOBJ_TEXT]):
                color = [c_uint() for _ in range(4)]
                crudo.FPDFPageObj_GetFillColor(objeto, *color)
                if min(c.value for c in color[:3]) > 245:
                    encontrados.append(
                        letras.get_text_bounded(*objeto.get_bounds()).strip()
                    )
    return [t for t in encontrados if t]
