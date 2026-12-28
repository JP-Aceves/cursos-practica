"""Junta las dos búsquedas por posición (RRF) y reordena con un modelo que lee el par entero."""

from collections.abc import Sequence
from functools import lru_cache

from sentence_transformers import CrossEncoder

from ventanilla.buscador.base import Conexion, Fragmento
from ventanilla.buscador.palabras import CAMPOS
from ventanilla.buscador.significado import con_contexto, vector_de_pregunta

REORDENADOR = "cross-encoder/mmarco-mMiniLMv2-L12-H384-v1"

HIBRIDA = f"""
WITH consulta AS (
    SELECT CAST(replace(CAST(plainto_tsquery('spanish', %(q)s) AS text), ' & ', ' | ') AS tsquery) AS q
), palabras AS (
    SELECT id, row_number() OVER (ORDER BY ts_rank_cd(fts, q) DESC, id) AS puesto
    FROM fragmentos, consulta WHERE fts @@ q AND vigente
    ORDER BY puesto LIMIT %(candidatos)s
), cercanos AS (
    SELECT id, embedding <=> %(v)s::vector AS distancia FROM fragmentos
    WHERE vigente AND embedding IS NOT NULL
    ORDER BY embedding <=> %(v)s::vector LIMIT %(candidatos)s
), significado AS (
    SELECT id, row_number() OVER (ORDER BY distancia, id) AS puesto FROM cercanos
), junta AS (
    SELECT id, coalesce(1.0 / (%(rrf)s + p.puesto), 0) + coalesce(1.0 / (%(rrf)s + s.puesto), 0) AS puntos
    FROM palabras p FULL JOIN significado s USING (id)
)
SELECT {CAMPOS} FROM junta JOIN fragmentos USING (id) ORDER BY puntos DESC, id LIMIT %(k)s
"""


def hibrida(con: Conexion, pregunta: str, k: int = 5, candidatos: int = 50, rrf: int = 60) -> list[Fragmento]:
    filas = con.execute(HIBRIDA, {"q": pregunta, "v": vector_de_pregunta(pregunta), "k": k,
                                  "candidatos": candidatos, "rrf": rrf})
    return [Fragmento.model_validate(f) for f in filas]


@lru_cache(maxsize=1)
def lector_de_pares() -> CrossEncoder:
    lector: CrossEncoder = CrossEncoder(REORDENADOR, device="cpu")
    return lector


def reordenar(pregunta: str, fragmentos: Sequence[Fragmento], k: int = 5) -> list[Fragmento]:
    if not fragmentos:
        return []
    notas = lector_de_pares().predict([(pregunta, con_contexto(f)) for f in fragmentos])
    pares = sorted(zip(notas, fragmentos, strict=True), key=lambda p: -p[0])
    return [f for _, f in pares[:k]]
