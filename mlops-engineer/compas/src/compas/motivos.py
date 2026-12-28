"""Por qué se va la gente: un modelo de lenguaje lee las notas de las llamadas."""

import csv
import hashlib
import json
import os
import sys
import time
import urllib.request
from collections import Counter
from pathlib import Path

MOTIVOS = ["precio", "horario", "salud", "mudanza", "trato", "otro"]
SERVIDOR = os.environ.get("LLM_URL", "http://localhost:8081/v1")
MODELO = os.environ.get("LLM_MODELO", "qwen2.5-1.5b-instruct-q4_k_m")
MINIMO = 0.80

PALABRAS = {
    "precio": ["caro", "cuota", "pagar", "euros", "descuento", "cuesta"],
    "horario": ["hora", "turno", "clase", "cerrado", "abrimos"],
    "salud": ["médico", "operan", "fisio", "embaraz", "hombro", "rodilla"],
    "mudanza": ["muda", "piso", "traslad", "vivir", "ciudad"],
    "trato": ["monitor", "recepción", "sucio", "rota", "correos", "cobraron"],
}


def version(prompt: str) -> str:
    """Modelo, instrucciones y ajustes: si cambia uno, es otra cosa."""
    return hashlib.sha256(f"{MODELO}|{prompt}|t=0".encode()).hexdigest()[:8]


def con_palabras(nota: str) -> str:
    puntos = {m: sum(p in nota for p in ps) for m, ps in PALABRAS.items()}
    mejor = max(puntos, key=puntos.get)
    return mejor if puntos[mejor] else "otro"


def con_modelo(nota: str, prompt: str) -> dict:
    cuerpo = {
        "model": MODELO,
        "temperature": 0,
        "max_tokens": 8,
        "messages": [
            {"role": "system", "content": prompt},
            {"role": "user", "content": nota},
        ],
    }
    p = urllib.request.Request(
        f"{SERVIDOR}/chat/completions",
        json.dumps(cuerpo).encode(),
        {"content-type": "application/json"},
    )
    t = time.perf_counter()
    r = json.load(urllib.request.urlopen(p, timeout=60))
    dijo = r["choices"][0]["message"]["content"].strip().lower().strip(". ")
    return {
        "motivo": dijo if dijo in MOTIVOS else "fuera",
        "dijo": dijo,
        "segundos": round(time.perf_counter() - t, 3),
        "entran": r["usage"]["prompt_tokens"],
        "salen": r["usage"]["completion_tokens"],
    }


def main() -> None:
    with open("llm/casos.csv") as f:
        casos = list(csv.DictReader(f, delimiter=";"))
    if sys.argv[1] == "palabras":
        nombre, filas = "palabras", [{"motivo": con_palabras(c["nota"])} for c in casos]
    else:
        prompt = Path(sys.argv[1]).read_text()
        nombre = f"{Path(sys.argv[1]).stem} {version(prompt)}"
        filas = [con_modelo(c["nota"], prompt) for c in casos]
    bien = [f["motivo"] == c["motivo"] for f, c in zip(filas, casos, strict=True)]
    fallos = Counter(
        (c["motivo"], f["motivo"])
        for f, c, b in zip(filas, casos, bien, strict=True)
        if not b
    )
    Path("salida").mkdir(exist_ok=True)
    with open("salida/trazas.jsonl", "a") as s:
        s.writelines(
            json.dumps({"version": nombre, **c, "dijo": f}) + "\n"
            for f, c in zip(filas, casos, strict=True)
        )
    acierto = sum(bien) / len(bien)
    print(f"{nombre}: {sum(bien)} de {len(bien)} ({acierto:.0%})")
    for (era, dijo), n in fallos.most_common(5):
        print(f"  {n} de {era} las llamó {dijo}")
    if "entran" in filas[0]:
        tiempos = sorted(f["segundos"] for f in filas)
        print(f"  p50 {tiempos[len(tiempos) // 2]:.2f} s, máximo {tiempos[-1]:.2f} s")
        entran, salen = (sum(f[k] for f in filas) for k in ("entran", "salen"))
        print(f"  {entran} tokens de entrada y {salen} de salida")
    sys.exit(acierto < MINIMO)


if __name__ == "__main__":
    main()
