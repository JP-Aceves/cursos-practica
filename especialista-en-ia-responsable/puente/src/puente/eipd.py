"""Lee la evaluación de impacto y dice si se puede empezar."""

from pathlib import Path

import yaml

TRAMOS = [(4, "bajo"), (9, "medio"), (16, "alto"), (25, "crítico")]


def nivel(probabilidad: int, dano: int) -> str:
    return next(n for tope, n in TRAMOS if probabilidad * dano <= tope)


def falta(papel: dict) -> list[str]:
    """Lo que el artículo 35 pide y no está."""
    huecos = [
        c
        for c in ("necesidad", "opinion_dpd", "consultados")
        if not papel.get(c)
    ]
    for r in papel["riesgos"]:
        for c in ("dano", "medida", "lleva"):
            if not r.get(c):
                huecos.append(f"{c} en «{r['que']}»")
    return huecos


def consultar(papel: dict) -> bool:
    """Si queda algo alto, antes hay que preguntar a la AEPD (art. 36)."""
    return any(
        nivel(*r["queda"]) in ("alto", "crítico") for r in papel["riesgos"]
    )


if __name__ == "__main__":
    papel = yaml.safe_load(Path("papeles/eipd.yaml").read_text())
    for r in papel["riesgos"]:
        paso = f"{nivel(*r['antes'])} -> {nivel(*r['queda'])}"
        print(f"{paso:18} {r['fase']:14} {r['que']}")
    print("falta:", falta(papel) or "nada")
    print("preguntar a la AEPD antes:", "sí" if consultar(papel) else "no")
