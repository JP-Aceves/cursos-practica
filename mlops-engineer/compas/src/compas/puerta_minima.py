"""Lo mínimo para que un modelo merezca seguir. Sale con error si no llega."""

import json
import sys

from compas import config

MINIMOS = {"auc": 0.68, "acierto_200": 0.18}


def main() -> None:
    medidas = json.loads((config.salida() / "medidas.json").read_text())
    mal = [f"{k} {medidas[k]:.3f} < {v}" for k, v in MINIMOS.items() if medidas[k] < v]
    print("\n".join(mal) or "pasa")
    sys.exit(bool(mal))


if __name__ == "__main__":
    main()
