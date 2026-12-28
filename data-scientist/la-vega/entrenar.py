"""Entrena el modelo elegido y guarda, a su lado, de dónde ha salido."""
import hashlib
import json
import platform
from datetime import date
from pathlib import Path

import joblib
import sklearn

from logistica import modelo, notas
from tabla import CORTE, GRUPOS, NUMEROS, separar, tabla

X = NUMEROS + GRUPOS
CARPETA = Path("modelos")


def huella(ruta):
    return hashlib.sha256(Path(ruta).read_bytes()).hexdigest()[:12]


def entrenar():
    antes, despues = separar(tabla())
    m = modelo().fit(antes[X], antes["baja"])
    n = notas(despues["baja"], m.predict_proba(despues[X])[:, 1])
    ficha = {"entrenado": date.today().isoformat(), "corte": CORTE, "columnas": X,
             "clientes": len(antes), "notas": {k: round(float(v), 3) for k, v in n.items()},
             "datos": {f: huella(f"datos/{f}.parquet") for f in ("clientes", "entregas")},
             "python": platform.python_version(), "scikit-learn": sklearn.__version__}
    return m, ficha


if __name__ == "__main__":
    m, ficha = entrenar()
    assert ficha["notas"]["auc"] > .62, "peor de lo esperado: no se guarda"
    CARPETA.mkdir(exist_ok=True)
    joblib.dump(m, CARPETA / "bajas.joblib")
    (CARPETA / "bajas.json").write_text(json.dumps(ficha, indent=2, ensure_ascii=False))
    print(json.dumps(ficha, indent=2, ensure_ascii=False))
