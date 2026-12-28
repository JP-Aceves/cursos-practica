"""Primera clasificación con el Reglamento de IA. Ordena; no sentencia."""

from pathlib import Path

import yaml

INVENTARIO = Path("papeles/inventario.yaml")
ANEXO_III = {
    "biometría", "infraestructuras", "educación", "empleo",
    "servicios esenciales", "policía", "fronteras", "justicia y votos",
}  # fmt: skip
FILTRO = {
    "tarea de trámite", "mejora algo ya hecho",
    "busca patrones después", "tarea preparatoria",
}  # fmt: skip


def inventario(fichero=INVENTARIO) -> list[dict]:
    return yaml.safe_load(fichero.read_text(encoding="utf-8"))


def clasificar(s: dict) -> tuple[str, str]:
    if not s["infiere"]:
        return "fuera", "no infiere: reglas escritas por personas"
    if s["indicio_art5"]:
        return "parar", f"posible prohibición, art. 5.1.{s['indicio_art5']}"
    if s["ambito"] is None:
        return "sin nivel", "no está en el anexo III"
    if s["ambito"] not in ANEXO_III:
        raise ValueError(f"{s['id']}: ámbito desconocido, {s['ambito']}")
    if s["perfila"]:
        return "alto riesgo", f"anexo III, {s['ambito']}, y perfila"
    if s["filtro"] in FILTRO:
        return "filtro 6.3", f"{s['filtro']}: se escribe y se registra"
    return "alto riesgo", f"anexo III, {s['ambito']}"


def avisos(s: dict) -> list[str]:
    """El artículo 50 va aparte: se suma a cualquier nivel."""
    salen = []
    if s["habla_con_personas"]:
        salen.append("50.1 decir que es una IA")
    if s["genera"]:
        salen.append("50.2 marcar lo generado")
    return salen


if __name__ == "__main__":
    for s in inventario():
        nivel, motivo = clasificar(s)
        extra = "; ".join(avisos(s)) if s["infiere"] else ""
        print(f"{s['id']} {s['nombre']:19} {nivel:12} {motivo}")
        if extra:
            print(" " * 38 + extra)
