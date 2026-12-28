"""uv run python -m ventanilla.buscador.informe: una tabla por buscador, con las mismas preguntas."""

from collections.abc import Callable
from pathlib import Path

from ventanilla.buscador.base import Conexion, Fragmento, conectar
from ventanilla.buscador.hibrida import hibrida, reordenar
from ventanilla.buscador.medir import leer_preguntas, medir, tabla
from ventanilla.buscador.palabras import por_palabras
from ventanilla.buscador.significado import por_significado

Buscador = Callable[[Conexion, str], list[Fragmento]]


def completa(con: Conexion, pregunta: str) -> list[Fragmento]:
    return reordenar(pregunta, hibrida(con, pregunta, k=20), k=5)


BUSCADORES: dict[str, Buscador] = {
    "palabras": por_palabras, "significado": por_significado, "híbrida": hibrida, "híbrida y reordenar": completa}


def ids_de(buscador: Buscador, con: Conexion) -> Callable[[str], list[str]]:
    return lambda pregunta: [f.id for f in buscador(con, pregunta)]


if __name__ == "__main__":
    preguntas = leer_preguntas(Path("corpus/preguntas.jsonl"))
    with conectar() as con:
        for nombre, buscador in BUSCADORES.items():
            print(f"\n{nombre}\n{tabla(medir(preguntas, ids_de(buscador, con)))}")
