"""Búsqueda por palabras con el buscador de texto de PostgreSQL."""

from ventanilla.buscador.base import Conexion, Fragmento

CAMPOS = "id, documento, titulo, version, vigente, seccion, pagina, texto"

TODAS = f"""SELECT {CAMPOS} FROM fragmentos, websearch_to_tsquery('spanish', %(q)s) AS q
WHERE fts @@ q AND vigente ORDER BY ts_rank_cd(fts, q) DESC, id LIMIT %(k)s"""

ALGUNA = f"""SELECT {CAMPOS} FROM fragmentos,
    CAST(replace(CAST(plainto_tsquery('spanish', %(q)s) AS text), ' & ', ' | ') AS tsquery) AS q
WHERE fts @@ q AND vigente ORDER BY ts_rank_cd(fts, q) DESC, id LIMIT %(k)s"""


def por_palabras(con: Conexion, pregunta: str, k: int = 5, todas: bool = False) -> list[Fragmento]:
    filas = con.execute(TODAS if todas else ALGUNA, {"q": pregunta, "k": k})
    return [Fragmento.model_validate(f) for f in filas]
