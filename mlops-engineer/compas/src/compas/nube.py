"""El mismo entrenamiento, con las carpetas que pone SageMaker AI."""

import json
import os
import signal
import sys
import traceback
from pathlib import Path

ML = Path(os.environ.get("ML_CARPETA", "/opt/ml"))


def ajustar() -> None:
    os.environ.setdefault("COMPAS_CRUDO", str(ML / "input/data/fotos"))
    os.environ.setdefault("COMPAS_LISTO", "/tmp/listo")
    os.environ.setdefault("COMPAS_SALIDA", str(ML / "model"))
    ajustes = ML / "input/config/hyperparameters.json"
    if ajustes.exists():  # todo llega como texto, también los números
        os.environ.setdefault("COMPAS_HOY", json.loads(ajustes.read_text())["hoy"])


def main() -> None:
    signal.signal(signal.SIGTERM, lambda *_: sys.exit("me han pedido parar"))
    ajustar()
    from compas import entrenar, preparar, puerta_minima

    try:
        for paso in (preparar, entrenar, puerta_minima):
            paso.main()
    except (Exception, SystemExit) as e:
        if isinstance(e, SystemExit) and not e.code:
            return
        fallo = ML / "output/failure"  # esto sale en la consola como motivo
        fallo.parent.mkdir(parents=True, exist_ok=True)
        fallo.write_text(traceback.format_exc()[-1000:])
        raise


if __name__ == "__main__":
    main()
