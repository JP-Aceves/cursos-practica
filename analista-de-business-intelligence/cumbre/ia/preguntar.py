"""Pregunta a un modelo local en tres condiciones y compara cada cifra con la buena. Descarga unos 8 GB."""
import json
import re
import sys
from pathlib import Path

import psycopg
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

AQUI = Path(__file__).parent
MODELO = "Qwen/Qwen3-4B"
CONEXION = "host=localhost port=5433 dbname=cumbre user=lector password=lector"
ORDEN = ("Escribe una sola consulta SQL de PostgreSQL que devuelva una fila con un número. "
         "Responde solo con la consulta, sin explicar nada.")


def ejecutar(sql):
    """La consulta corre con un usuario que solo lee, y con diez segundos como mucho."""
    try:
        with psycopg.connect(CONEXION, options="-c statement_timeout=10000 -c search_path=bi,origen") as c:
            fila = c.execute(sql).fetchone()
            return float(fila[0]) if fila and fila[0] is not None else None
    except (psycopg.Error, TypeError, ValueError) as e:
        return f"{type(e).__name__}: {str(e).splitlines()[0]}"


def consultas(modelo, tok, contexto, preguntas):
    textos = [tok.apply_chat_template(
        [{"role": "system", "content": f"{contexto}\n{ORDEN}"}, {"role": "user", "content": p}],
        tokenize=False, add_generation_prompt=True, enable_thinking=False) for p in preguntas]
    lote = tok(textos, return_tensors="pt", padding=True)
    with torch.inference_mode():
        salida = modelo.generate(**lote, max_new_tokens=260, do_sample=False)
    for s in salida:
        texto = tok.decode(s[lote["input_ids"].shape[1]:], skip_special_tokens=True)
        yield re.sub(r"^```\w*|```$", "", texto.strip()).strip().rstrip(";")


def main():
    preguntas = json.loads((AQUI / "preguntas.json").read_text())
    tok = AutoTokenizer.from_pretrained(MODELO, padding_side="left")
    modelo = AutoModelForCausalLM.from_pretrained(MODELO, dtype=torch.bfloat16)
    salida = []
    for nombre in sys.argv[1:] or ["origen", "origen_reglas", "estrella"]:
        contexto = (AQUI / f"{nombre}.txt").read_text()
        aciertos = 0
        for p, sql in zip(preguntas, consultas(modelo, tok, contexto, [p["pregunta"] for p in preguntas])):
            buena, dada = ejecutar(p["sql"]), ejecutar(sql)
            bien = isinstance(dada, float) and abs(dada - buena) <= max(0.005, abs(buena) * 0.001)
            aciertos += bien
            salida.append({"contexto": nombre, "pregunta": p["pregunta"], "buena": buena,
                           "dada": dada, "bien": bien, "sql": sql})
        print(f"{nombre:15} {aciertos} de {len(preguntas)}", flush=True)
        (AQUI / "resultados.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
