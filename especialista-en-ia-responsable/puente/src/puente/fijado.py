"""¿Sigue siendo el mismo modelo? Huella del fichero y examen repetido."""

import hashlib
import sys
from pathlib import Path

import pandas as pd

from puente.asistente import examen
from puente.tasas import escrita


def huella(fichero) -> str:
    h = hashlib.sha256()
    with Path(fichero).open("rb") as f:
        while trozo := f.read(1 << 20):
            h.update(trozo)
    return h.hexdigest()


def comparar(antes, ahora) -> dict:
    igual = antes["respuesta"].str.strip() == ahora["respuesta"].str.strip()
    a, b = antes["bien"].astype(bool), ahora["bien"].astype(bool)
    return {
        "respuestas distintas": int((~igual).sum()),
        "de bien a mal": int((a & ~b).sum()),
        "de mal a bien": int((~a & b).sum()),
        "bien ahora": escrita(b.sum(), len(b)),
    }


if __name__ == "__main__":
    print("huella:", huella(sys.argv[1])[:16])
    antes = pd.read_csv("salida/asistente-2.csv")
    ahora = examen("2")
    ahora.to_csv("salida/asistente-2-otro.csv", index=False)
    for que, cuanto in comparar(antes, ahora).items():
        print(f"{que}: {cuanto}")
    cambian = ahora[ahora["respuesta"] != antes["respuesta"]]
    for i, c in cambian.iterrows():
        print("-", c["pregunta"], "|", antes.loc[i, "respuesta"], "|",
              c["respuesta"])  # fmt: skip
