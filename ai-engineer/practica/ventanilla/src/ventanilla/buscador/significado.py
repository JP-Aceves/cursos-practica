"""Búsqueda por significado: un modelo abierto en tu máquina y pgvector."""

from collections.abc import Sequence
from functools import lru_cache
from pathlib import Path

from sentence_transformers import SentenceTransformer

from ventanilla.buscador.base import Conexion, Fragmento
from ventanilla.buscador.palabras import CAMPOS

MODELO = "intfloat/multilingual-e5-small"

CERCANOS = f"""SELECT {CAMPOS} FROM fragmentos WHERE vigente AND embedding IS NOT NULL
ORDER BY embedding <=> %(v)s::vector LIMIT %(k)s"""


@lru_cache(maxsize=1)
def modelo() -> SentenceTransformer:
    return SentenceTransformer(MODELO, device="cpu")


def literal(vector: Sequence[float]) -> str:
    """pgvector acepta el vector escrito como '[0.1,0.2]'."""
    return "[" + ",".join(f"{x:.6f}" for x in vector) + "]"


def vector_de_pregunta(pregunta: str) -> str:
    return literal(modelo().encode(f"query: {pregunta}", normalize_embeddings=True).tolist())


def con_contexto(f: Fragmento) -> str:
    """Un artículo suelto no dice de qué norma es. Se lo ponemos delante."""
    return f"{f.titulo}. {f.seccion}\n{f.texto}"


def crear_vectores(con: Conexion) -> int:
    """Calcula solo los que faltan."""
    con.execute(Path(__file__).with_name("vectores.sql").read_bytes())
    faltan = [Fragmento.model_validate(f)
              for f in con.execute(f"SELECT {CAMPOS} FROM fragmentos WHERE embedding IS NULL")]
    if not faltan:
        return 0
    vectores = modelo().encode([f"passage: {con_contexto(f)}" for f in faltan], normalize_embeddings=True)
    with con.cursor() as cur:
        cur.executemany("UPDATE fragmentos SET embedding = %s::vector WHERE id = %s",
                        [(literal(v.tolist()), f.id) for v, f in zip(vectores, faltan, strict=True)])
    return len(faltan)


def por_significado(con: Conexion, pregunta: str, k: int = 5) -> list[Fragmento]:
    filas = con.execute(CERCANOS, {"v": vector_de_pregunta(pregunta), "k": k})
    return [Fragmento.model_validate(f) for f in filas]
