"""Apuntar el entrenamiento en MLflow y dejar el modelo empaquetado con su contrato."""

import hashlib
import json
import os
import subprocess
from pathlib import Path

import mlflow
import pandas as pd
from mlflow import MlflowClient
from mlflow.models import infer_signature

from compas import config, modelo
from compas.datos import RASGOS

NOMBRE = "compas-bajas"
SEGUROS = [
    "numpy.dtype",
    "sklearn._loss.link.Interval",
    "sklearn._loss.link.LogitLink",
    "sklearn._loss.loss.HalfBinomialLoss",
    "sklearn.ensemble._hist_gradient_boosting.binning._BinMapper",
    "sklearn.ensemble._hist_gradient_boosting.predictor.TreePredictor",
]


def git() -> str:
    if v := os.environ.get("COMPAS_VERSION"):
        return v
    orden = ["git", "rev-parse", "HEAD"]
    r = subprocess.run(orden, capture_output=True, text=True, check=False)
    return r.stdout.strip() or "sin-git"


def huella(fichero: Path) -> str:
    return hashlib.md5(fichero.read_bytes()).hexdigest()


def ya_registrado(clave: str) -> str | None:
    """Si este mismo entrenamiento ya se hizo, su versión. Repetir no crea otra."""
    vistas = MlflowClient().search_model_versions(
        f"name = '{NOMBRE}' and tags.clave = '{clave}'"
    )
    return vistas[0].version if vistas else None


def registrar(p: dict, listo: Path) -> str:
    entreno = pd.read_parquet(listo / "entreno.parquet")
    prueba = pd.read_parquet(listo / "prueba.parquet")
    origen = {"git": git(), "datos": huella(listo / "entreno.parquet")}
    todo = json.dumps([origen, p], sort_keys=True)
    clave = hashlib.md5(todo.encode()).hexdigest()
    if version := ya_registrado(clave):
        return version
    mlflow.set_experiment("bajas")
    with mlflow.start_run(run_name=f"hasta-{p['datos']['hoy']}"):
        mlflow.set_tags(origen)
        mlflow.log_params(p["modelo"] | p["datos"])
        m = modelo.entrenar(entreno, p["modelo"])
        mlflow.log_metrics(modelo.medir(m, prueba))
        ejemplo = prueba[RASGOS].head(3)
        info = mlflow.sklearn.log_model(
            m,
            name="modelo",
            signature=infer_signature(ejemplo, m.predict_proba(ejemplo)),
            input_example=ejemplo,
            pyfunc_predict_fn="predict_proba",
            serialization_format="skops",
            skops_trusted_types=SEGUROS,
            registered_model_name=NOMBRE,
        )
    v = str(info.registered_model_version)
    MlflowClient().set_model_version_tag(NOMBRE, v, "clave", clave)
    return v


def main() -> None:
    version = registrar(config.leer(), config.listo())
    config.salida().mkdir(parents=True, exist_ok=True)
    (config.salida() / "version.txt").write_text(version)
    print(json.dumps({"version": version}))


if __name__ == "__main__":
    main()
