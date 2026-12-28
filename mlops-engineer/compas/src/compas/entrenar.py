import json

import pandas as pd
import skops.io as sio

from compas import config, modelo


def main() -> None:
    p, listo, salida = config.leer()["modelo"], config.listo(), config.salida()
    m = modelo.entrenar(pd.read_parquet(listo / "entreno.parquet"), p)
    medidas = modelo.medir(m, pd.read_parquet(listo / "prueba.parquet"))
    salida.mkdir(parents=True, exist_ok=True)
    sio.dump(m, salida / "modelo.skops")
    (salida / "medidas.json").write_text(json.dumps(medidas, indent=2) + "\n")
    print(json.dumps(medidas))


if __name__ == "__main__":
    main()
