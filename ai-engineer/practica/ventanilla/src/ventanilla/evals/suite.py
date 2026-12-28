"""Pasa los casos por Ventanilla y falla si se rompe algo que antes salía siempre.

uv run python -m ventanilla.evals.suite datos/suite.jsonl --base evals/base.json
uv run python -m ventanilla.evals.suite datos/suite.jsonl --base evals/base.json --guardar
"""

import argparse
import hashlib
import subprocess
import sys
from collections.abc import Callable, Sequence
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path

import anthropic
from pydantic import BaseModel

from ventanilla.buscador.base import Fragmento, conectar
from ventanilla.buscador.palabras import por_palabras
from ventanilla.buscador.responder import Contestacion, problemas, responder
from ventanilla.config import leer_ajustes
from ventanilla.evals.cuentas import wilson
from ventanilla.evals.trazas import leer
from ventanilla.prompts.respuesta import INSTRUCCIONES


class Caso(BaseModel):
    id: str
    pregunta: str
    relevantes: list[str]


class Ejecucion(BaseModel):
    """Lo que hace falta para repetirla y para saber qué cambió."""

    fecha: str
    commit: str
    prompt: str
    modelo: str
    intentos: int
    aciertos: dict[str, int]

    @property
    def regresion(self) -> set[str]:
        """Los casos que salen siempre. Los demás son de capacidad: se miran, no bloquean."""
        return {c for c, n in self.aciertos.items() if n == self.intentos}


def bien(caso: Caso, r: Contestacion, fragmentos: Sequence[Fragmento]) -> bool:
    if not caso.relevantes:
        return r.se_calla
    return not r.se_calla and not problemas(r, fragmentos) and bool({c.fragmento for c in r.citas} & set(caso.relevantes))


def commit() -> str:
    return subprocess.run(["git", "rev-parse", "--short", "HEAD"], check=False, capture_output=True,
                          text=True).stdout.strip()


def ejecutar(casos: Sequence[Caso], probar: Callable[[Caso], bool], modelo: str, intentos: int) -> Ejecucion:
    with ThreadPoolExecutor(8) as hilos:
        notas = list(hilos.map(probar, [c for c in casos for _ in range(intentos)]))
    return Ejecucion(
        fecha=datetime.now(UTC).isoformat(timespec="seconds"),
        commit=commit(),
        prompt=hashlib.sha256(INSTRUCCIONES.encode()).hexdigest()[:8],
        modelo=modelo, intentos=intentos,
        aciertos={c.id: sum(notas[i * intentos:(i + 1) * intentos]) for i, c in enumerate(casos)},
    )


def rotos(base: Ejecucion, ahora: Ejecucion, tolera: int = 1) -> dict[str, int]:
    """Los que antes salían siempre y ahora fallan más veces de las que se toleran."""
    return {c: ahora.aciertos[c] for c in sorted(base.regresion & ahora.aciertos.keys())
            if ahora.intentos - ahora.aciertos[c] > tolera}


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("casos", type=Path)
    p.add_argument("--base", type=Path, required=True)
    p.add_argument("--modelo", default="claude-haiku-5-5")
    p.add_argument("--intentos", type=int, default=5)
    p.add_argument("--guardar", action="store_true", help="esta ejecución pasa a ser la base")
    a = p.parse_args()
    ajustes = leer_ajustes()
    cliente = anthropic.Anthropic(api_key=ajustes.clave.get_secret_value(), base_url=ajustes.base_url)

    def probar(caso: Caso) -> bool:
        with conectar() as con:
            fragmentos = por_palabras(con, caso.pregunta)
        return bien(caso, responder(cliente, a.modelo, caso.pregunta, fragmentos), fragmentos)

    ahora = ejecutar(leer(a.casos, Caso), probar, a.modelo, a.intentos)
    total = wilson(sum(ahora.aciertos.values()), len(ahora.aciertos) * a.intentos)
    print(f"commit {ahora.commit or '-'} · prompt {ahora.prompt} · {a.modelo}")
    print(f"acierto {total.tasa:.2f} · salen siempre {len(ahora.regresion)} de {len(ahora.aciertos)}")
    if a.guardar:
        a.base.write_text(ahora.model_dump_json(indent=1) + "\n")
        return 0
    malos = rotos(Ejecucion.model_validate_json(a.base.read_text()), ahora)
    for caso, n in malos.items():
        print(f"ROTO {caso}: antes {a.intentos} de {a.intentos}, ahora {n}")
    print("No se puede fusionar." if malos else "Nada roto.")
    return 1 if malos else 0


if __name__ == "__main__":
    sys.exit(main())
