"""BPE a mano: junta el par de letras que más se repite, una y otra vez. Y tres tokenizadores de verdad."""
import re
from collections import Counter

from transformers import AutoTokenizer

from base import mensajes


def juntar(palabra, par):
    """Sustituye cada aparición del par por un solo símbolo."""
    salida, i = [], 0
    while i < len(palabra):
        if palabra[i:i + 2] == par:
            salida.append(par[0] + par[1])
            i += 2
        else:
            salida.append(palabra[i])
            i += 1
    return tuple(salida)


def aprender(textos, veces):
    """Devuelve las uniones en el orden en que se aprenden."""
    palabras = Counter(p for t in textos for p in re.findall(r"\w+", t.lower()))
    palabras = {tuple(p) + ("_",): n for p, n in palabras.items()}       # «_» marca el final de palabra
    uniones = []
    for _ in range(veces):
        pares = Counter()
        for p, n in palabras.items():
            for par in zip(p, p[1:]):
                pares[par] += n
        mejor = max(pares, key=lambda k: (pares[k], k))
        uniones.append(mejor)
        palabras = {juntar(p, mejor): n for p, n in palabras.items()}
    return uniones


def trocear(palabra, uniones):
    p = tuple(palabra) + ("_",)
    for par in uniones:
        p = juntar(p, par)
    return p


def main():
    uniones = aprender([x["texto"] for x in mensajes("entreno")], 300)
    print("primeras uniones:", *["".join(u) for u in uniones[:12]])
    for p in ("paquete", "paquetito", "desempaquetado"):
        print(f"{p:15}", *trocear(p, uniones))
    frases = {"castellano": "¿Dónde está mi paquete? Lleva tres días en el almacén.",
              "inglés": "Where is my parcel? It has been in the warehouse for three days."}
    for nombre in ("openai-community/gpt2", "intfloat/multilingual-e5-small", "Qwen/Qwen3-0.6B"):
        tok = AutoTokenizer.from_pretrained(nombre)
        n = {k: len(tok(f, add_special_tokens=False)["input_ids"]) for k, f in frases.items()}
        print(f"{nombre:32} vocabulario {len(tok):7} · {n}")
    print(tok.convert_ids_to_tokens(tok("CZ-51471")["input_ids"]))


if __name__ == "__main__":
    main()
