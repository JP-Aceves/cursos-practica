"""Crea los PDF del corpus y el fichero de artículos a partir de fuente/. Solo hace falta para cambiarlo."""

import io
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

AQUI = Path(__file__).parent
CHROME = sys.argv[1] if len(sys.argv) > 1 else "chromium"
TABLAS = {
    "TABLA_BECAS": """<table><tr><th rowspan=2>Miembros de la familia</th><th colspan=2>Renta máxima anual</th></tr>
<tr><th>Ayuda completa</th><th>Media ayuda</th></tr>
<tr><td>1</td><td>14.200 €</td><td>17.800 €</td></tr><tr><td>2</td><td>21.900 €</td><td>27.400 €</td></tr>
<tr><td>3</td><td>28.600 €</td><td>35.700 €</td></tr><tr><td>4</td><td>33.900 €</td><td>42.400 €</td></tr>
<tr><td>5 o más</td><td>38.300 €</td><td>47.900 €</td></tr></table>""",
    "TABLA_EXAMENES": """<table><tr><th>Convocatoria</th><th>Desde</th><th>Hasta</th></tr>
<tr><td>Ordinaria, primer cuatrimestre</td><td>11 de enero de 2027</td><td>27 de enero de 2027</td></tr>
<tr><td>Ordinaria, segundo cuatrimestre</td><td>24 de mayo de 2027</td><td>11 de junio de 2027</td></tr>
<tr><td>Extraordinaria</td><td>21 de junio de 2027</td><td>7 de julio de 2027</td></tr></table>""",
}
CSS = """@page{size:A4;margin:24mm 22mm;@top-left{content:"Universidad de Valdemar · Secretaría";font:9pt Georgia}
@bottom-right{content:"Página " counter(page) " de " counter(pages);font:9pt Georgia}}
body{font:12pt/1.55 Georgia,serif}h1{font-size:20pt;margin:0}h2{font-size:13pt;margin:20pt 0 4pt;break-after:avoid}
p{margin:0}table{border-collapse:collapse;margin:8pt 0;width:100%;font-size:11pt}td,th{border:1px solid #555;padding:4pt 7pt}
.meta{color:#444;font-size:10pt;margin:4pt 0 10pt}.dos{columns:2;column-gap:10mm}.oculto{color:#fff;font-size:3pt}"""


def leer(ruta: Path) -> tuple[dict[str, str], list[tuple[str, str]]]:
    cabecera, *partes = re.split(r"^## ", ruta.read_text(), flags=re.MULTILINE)
    meta = dict(linea.split(": ", 1) for linea in cabecera.strip().splitlines())
    return meta, [(p.split("\n", 1)[0].strip(), p.split("\n", 1)[1].strip()) for p in partes]


def texto_de_tabla(html: str) -> str:
    filas = re.findall(r"<tr>(.*?)</tr>", html, flags=re.DOTALL)
    return "\n".join(" | ".join(re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", f)) for f in filas)


def main() -> None:
    (AQUI / "pdf").mkdir(exist_ok=True)
    articulos = []
    for ruta in sorted((AQUI / "fuente").glob("*.md")):
        meta, partes = leer(ruta)
        cuerpo = ""
        for n, (titulo, texto) in enumerate(partes, 1):
            html = texto
            for clave, tabla in TABLAS.items():
                html = html.replace(f"|{clave}|", tabla)
                texto = texto.replace(f"|{clave}|", texto_de_tabla(tabla))
            cuerpo += f"<h2>{titulo}</h2><p>{html}</p>"
            articulos.append({"id": f"{meta['codigo']}#{n}", "documento": meta["codigo"], "titulo": meta["titulo"],
                              "version": meta["version"], "vigente": meta["estado"] == "vigente",
                              "seccion": titulo, "texto": texto})
        oculto = f"<p class=oculto>{meta['oculto']}</p>" if "oculto" in meta else ""
        html = (f"<!doctype html><html lang=es><meta charset=utf-8><title>{meta['titulo']}</title><style>{CSS}</style>"
                f"<h1>{meta['titulo']}</h1><p class=meta>{meta['codigo']} · versión {meta['version']} · {meta['estado']}"
                f"</p><div class='{'dos' if meta.get('columnas') == '2' else ''}'>{cuerpo}{oculto}</div>")
        destino = AQUI / "pdf" / f"{ruta.stem}.pdf"
        with tempfile.TemporaryDirectory() as d:
            origen = Path(d) / "x.html"
            origen.write_text(html)
            subprocess.run([CHROME, "--headless", "--no-pdf-header-footer", f"--print-to-pdf={destino}", str(origen)],
                           check=True, capture_output=True)
        if meta.get("escaneado"):
            escanear(destino)
    with (AQUI / "articulos.jsonl").open("w") as f:
        f.writelines(json.dumps(a, ensure_ascii=False) + "\n" for a in articulos)
    print(len(articulos), "artículos")


def escanear(ruta: Path) -> None:
    """Cambia el PDF por una foto algo torcida de sí mismo: se lee, pero no tiene texto dentro."""
    import pypdfium2
    from PIL import Image, ImageFilter

    pagina = pypdfium2.PdfDocument(ruta)[0].render(scale=2.1).to_pil().convert("L")
    pagina = pagina.rotate(0.8, fillcolor=240, resample=Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(0.6))
    foto = io.BytesIO()
    pagina.save(foto, "PDF", resolution=150)
    ruta.write_bytes(foto.getvalue())


main()
