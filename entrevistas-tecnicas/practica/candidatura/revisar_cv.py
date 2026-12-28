"""Revisa las viñetas de un CV en inglés: verbo, medida y longitud."""

import re
import sys
from pathlib import Path

VERBOS = {
    "automated", "built", "cut", "designed", "fixed", "implemented",
    "improved", "led", "migrated", "reduced", "taught", "tested", "wrote",
}
MAX_PALABRAS = 30


def revisar(vineta: str) -> list[str]:
    palabras = vineta.split()
    if not palabras:
        return ["vacía"]
    avisos = []
    if palabras[0].lower() not in VERBOS:
        avisos.append(f"empieza por «{palabras[0]}»: mejor un verbo de acción")
    if not re.search(r"\d", vineta):
        avisos.append("sin medida: ¿cómo se nota el resultado?")
    if len(palabras) > MAX_PALABRAS:
        avisos.append(f"{len(palabras)} palabras: recorta a {MAX_PALABRAS}")
    return avisos


def main() -> None:
    texto = Path(sys.argv[1]).read_text(encoding="utf-8")
    for linea in texto.splitlines():
        if linea.startswith("- "):
            avisos = revisar(linea[2:])
            print("BIEN " if not avisos else "MIRA ", linea[2:])
            for aviso in avisos:
                print("      ·", aviso)


if __name__ == "__main__":
    main()
