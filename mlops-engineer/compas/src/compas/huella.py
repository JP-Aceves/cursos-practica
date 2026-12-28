"""La huella de un modelo es la de lo que contesta, no la del fichero."""

import hashlib

import pandas as pd
import skops.io as sio

from compas.datos import RASGOS


def main() -> None:
    m = sio.load(
        "salida/modelo.skops", trusted=sio.get_untrusted_types(file="salida/modelo.skops")
    )
    t = pd.read_parquet("datos/listo/prueba.parquet")
    nota = m.predict_proba(t[RASGOS])[:, 1].round(9)
    print(hashlib.sha256(nota.tobytes()).hexdigest()[:12])


if __name__ == "__main__":
    main()
