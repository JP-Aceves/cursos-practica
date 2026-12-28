"""De una versión del modelo a todo lo que la hizo: código, datos, ajustes y examen."""

import json
import sys

from mlflow import MlflowClient

from compas.puerta import en_produccion
from compas.registro import NOMBRE


def main() -> None:
    c = MlflowClient()
    v = sys.argv[1] if len(sys.argv) > 1 else en_produccion(c)
    version = c.get_model_version(NOMBRE, v)
    run = c.get_run(version.run_id)
    interesa = ("hoy", "semanas_prueba", "plazo_dias", "max_iter", "learning_rate")
    rastro = {
        "version": v,
        "puerta": version.tags.get("puerta", "sin pasar"),
        "codigo": run.data.tags.get("git"),
        "datos": run.data.tags.get("datos"),
        "ajustes": {k: run.data.params.get(k) for k in interesa},
        "examen": {k: round(m, 3) for k, m in run.data.metrics.items()},
    }
    print(json.dumps(rastro, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
