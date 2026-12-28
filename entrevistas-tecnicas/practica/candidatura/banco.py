"""Banco de historias: qué temas cubre, cuánto duran y qué les falta."""
import re
import sys
from pathlib import Path

TEMAS = ["equipo", "conflicto", "fallo", "iniciativa", "ambiguedad", "aprender"]
PARTES = {"S": "situación", "T": "tarea", "A": "acción", "R": "resultado"}


def leer(texto: str) -> dict:
    historia = {"titulo": "", "temas": [], "partes": {}}
    for linea in texto.splitlines():
        if linea.startswith("# "):
            historia["titulo"] = linea[2:].strip()
        elif linea.startswith("temas:"):
            historia["temas"] = [t.strip() for t in linea[6:].split(",")]
        elif m := re.match(r"([STARL]): (.+)", linea):
            historia["partes"][m[1]] = m[2]
    return historia


def cuenta(texto: str, palabra: str) -> int:
    return len(re.findall(rf"\b{palabra}\b", texto, re.IGNORECASE))


def avisos(historia: dict, ritmo: int = 120) -> list[str]:
    """`ritmo`: tus palabras por minuto en inglés. Mídelo grabándote."""
    partes, salida = historia["partes"], []
    for letra, nombre in PARTES.items():
        if letra not in partes:
            salida.append(f"falta la {nombre}" if letra != "R" else "falta el resultado")
    accion = partes.get("A", "")
    if accion and cuenta(accion, "we") >= cuenta(accion, "I"):
        salida.append("la acción dice «we» más que «I»")
    total = sum(len(p.split()) for p in partes.values())
    contexto = sum(len(partes.get(x, "").split()) for x in "ST")
    if total and contexto > total / 3:
        salida.append("el contexto ocupa más de un tercio")
    if total / ritmo > 2:
        salida.append(f"dura {total / ritmo:.1f} minutos")
    return salida


def huecos(historias: list[dict]) -> list[str]:
    cubiertos = {t for h in historias for t in h["temas"]}
    return [t for t in TEMAS if t not in cubiertos]


if __name__ == "__main__":
    carpeta = Path(sys.argv[1] if len(sys.argv) > 1 else "historias")
    historias = [leer(f.read_text(encoding="utf-8")) for f in sorted(carpeta.glob("*.md"))]
    for h in historias:
        marcas = " ".join("X" if t in h["temas"] else "." for t in TEMAS)
        print(f"{marcas}  {h['titulo']}")
        for aviso in avisos(h):
            print(f"             - {aviso}")
    print("Sin cubrir:", ", ".join(huecos(historias)) or "nada")
