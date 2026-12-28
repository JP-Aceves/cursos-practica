"""uv run python -m proyecto.puerta · comprueba lo pactado y sale con error si algo no llega."""

import json
import re
import sys
import time
from collections.abc import Callable, Sequence
from math import ceil
from pathlib import Path

import yaml
from pydantic import BaseModel, model_validator

from proyecto.responder import Respuesta, responder


class Criterio(BaseModel, extra="forbid"):
    id: str
    que_mide: str
    minimo: float | None = None
    maximo: float | None = None
    si_no: str

    @model_validator(mode="after")
    def uno_de_los_dos(self) -> Criterio:
        if (self.minimo is None) == (self.maximo is None):
            raise ValueError(f"«{self.id}» necesita un mínimo o un máximo, y solo uno")
        return self

    def cumple(self, valor: float) -> bool:
        return valor >= self.minimo if self.minimo is not None else valor <= (self.maximo or 0)


class Pacto(BaseModel, extra="forbid"):
    cliente: str
    tarea: str
    no_hace: list[str]
    criterios: list[Criterio]


class Caso(BaseModel):
    id: str
    pregunta: str
    debe_decir: list[str] | None        # None: no hay respuesta y tiene que decirlo


def bien(caso: Caso, r: Respuesta) -> bool:
    if caso.debe_decir is None:
        return not r.sabe
    return r.sabe and all(re.search(rf"\b{re.escape(d)}\b", r.texto, re.IGNORECASE) for d in caso.debe_decir)


def medir(casos: Sequence[Caso], contestar: Callable[[str], Respuesta]) -> tuple[dict[str, float], list[str]]:
    segundos, resultado = [], {}
    for c in casos:
        inicio = time.perf_counter()
        r = contestar(c.pregunta)
        segundos.append(time.perf_counter() - inicio)
        resultado[c.id] = bien(c, r)
    con = [resultado[c.id] for c in casos if c.debe_decir is not None]
    sin = [resultado[c.id] for c in casos if c.debe_decir is None]
    medidas = {"acierta": sum(con) / len(con), "calla": sum(sin) / len(sin),
               "segundos_p95": sorted(segundos)[ceil(0.95 * len(segundos)) - 1]}
    return medidas, [i for i, ok in resultado.items() if not ok]


def main() -> int:
    pacto = Pacto.model_validate(yaml.safe_load(Path("criterios.yaml").read_text()))
    casos = [Caso.model_validate(json.loads(li)) for li in Path("evals/casos.jsonl").read_text().splitlines() if li]
    medidas, mal = medir(casos, responder)
    fallan = 0
    for c in pacto.criterios:
        ok = c.cumple(medidas[c.id])
        fallan += not ok
        print(f"{'bien ' if ok else 'FALLA'} {c.id:13} {medidas[c.id]:.2f}" + ("" if ok else f"  {c.si_no}"))
    print(f"{len(casos)} casos. Mal: {', '.join(mal) or 'ninguno'}")
    return int(fallan > 0)


if __name__ == "__main__":
    sys.exit(main())
