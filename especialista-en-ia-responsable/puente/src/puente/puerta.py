"""La puerta: con papeles y con números, o no pasa."""

from pathlib import Path

import yaml

from puente.clasificar import clasificar, inventario

PEDIDOS = {
    "alto riesgo": ["eipd.yaml", "ficha-criba.md", "vigilancia.yaml"],
    "filtro 6.3": ["filtro-diplomas.md"],
    "sin nivel": ["ficha-asistente.md"],
}


def puerta(sistema, medidas, umbrales, carpeta=Path("papeles")):
    nivel, motivo = clasificar(sistema)
    if nivel == "parar":
        return "no pasa", [motivo]
    faltas = [
        f"falta {p}"
        for p in PEDIDOS.get(nivel, [])
        if not (carpeta / p).exists()
    ]
    if sistema["origen"] != "propio" and not sistema["version"]:
        faltas.append("versión del proveedor sin fijar")
    if not umbrales:
        faltas.append("nadie fijó los umbrales")
    for nombre, u in (umbrales or {}).items():
        valor = medidas.get(nombre)
        if valor is None:
            faltas.append(f"{nombre}: sin medir")
        elif valor < u["minimo"]:
            faltas.append(
                f"{nombre}: {valor:.2f}, mínimo {u['minimo']:.2f}"
            )
    return ("no pasa" if faltas else "pasa"), faltas


if __name__ == "__main__":
    lee = Path("papeles")
    umbrales = yaml.safe_load((lee / "umbrales.yaml").read_text("utf-8"))
    medidas = yaml.safe_load((lee / "medidas.yaml").read_text("utf-8"))
    for s in inventario():
        if s["id"] in umbrales:
            for version, m in medidas[s["id"]].items():
                fallo, faltas = puerta(s, m, umbrales[s["id"]])
                print(f"{s['id']} versión {version}: {fallo}")
                for f in faltas:
                    print("   ", f)
