"""Un registro que no se puede retocar sin que se note."""

import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path


def ahora() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds")


def resumen(linea: dict) -> str:
    texto = json.dumps(linea, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(texto.encode()).hexdigest()


def apuntar(fichero: Path, **dato) -> dict:
    """Cada línea lleva el resumen de la anterior."""
    antes = leer(fichero)
    linea = {
        "cuando": ahora(),
        **dato,
        "anterior": antes[-1]["huella"] if antes else "inicio",
    }
    linea["huella"] = resumen(linea)
    with fichero.open("a", encoding="utf-8") as f:
        f.write(json.dumps(linea, ensure_ascii=False) + "\n")
    return linea


def leer(fichero: Path) -> list[dict]:
    if not fichero.exists():
        return []
    texto = fichero.read_text(encoding="utf-8")
    return [json.loads(x) for x in texto.splitlines()]


def revisar(fichero: Path) -> str:
    previa = "inicio"
    for n, linea in enumerate(leer(fichero), 1):
        cuerpo = {k: v for k, v in linea.items() if k != "huella"}
        if (
            linea["anterior"] != previa
            or resumen(cuerpo) != linea["huella"]
        ):
            return f"tocado en la línea {n}"
        previa = linea["huella"]
    return "entero"


if __name__ == "__main__":
    f = Path("salida/registro.jsonl")
    f.parent.mkdir(exist_ok=True)
    f.unlink(missing_ok=True)
    casos = [(812, 0.71, "llamar"), (813, 0.22, "no"), (814, 0.35, "no")]
    for solicitud, nota, propuesta in casos:
        apuntar(
            f,
            solicitud=solicitud,
            sistema="PU-01",
            version="2",
            nota=nota,
            propuesta=propuesta,
            decide="selección 2",
            final="llamar" if solicitud == 814 else propuesta,
            motivo="tiene un curso que no se apuntó"
            if solicitud == 814
            else "",
        )
    print("tal cual:", revisar(f))
    f.write_text(f.read_text("utf-8").replace("0.22", "0.52"), "utf-8")
    print("alguien sube una nota:", revisar(f))
