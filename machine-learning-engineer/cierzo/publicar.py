"""Entrena un candidato, lo apunta en MLflow y solo lo pone en producción si gana al que hay."""
import json
import os
import shutil
import sys
from pathlib import Path

import mlflow
import skops.io as sio
from mlflow import MlflowClient
from sklearn.metrics import average_precision_score, roc_auc_score

from base import NUMEROS, arboles, envios, recta

NOMBRE, DESTINO, MARGEN = "envios-tarde", Path("modelos/produccion"), 0.002
COLUMNAS = [*NUMEROS, "centro"]
RECETAS = {"recta": recta, "arboles": arboles}
CORTE = 0.30


def entrenar(receta, entreno, val):
    modelo = RECETAS[receta]().fit(entreno[COLUMNAS], entreno.tarde)
    p = modelo.predict_proba(val[COLUMNAS])[:, 1]
    return modelo, {"auc": roc_auc_score(val.tarde, p), "ap": average_precision_score(val.tarde, p)}


def apuntar(receta, modelo, notas, entreno):
    """Guarda con qué se entrenó, qué sacó y el fichero. Devuelve la versión."""
    with mlflow.start_run(run_name=receta) as vuelta:
        mlflow.log_params({"receta": receta, "filas": len(entreno), "hasta": str(entreno.fecha.max().date())})
        mlflow.log_metrics(notas)
        Path("modelos").mkdir(exist_ok=True)
        sio.dump(modelo, "modelos/envios.skops")
        mlflow.log_artifact("modelos/envios.skops")
        cliente = MlflowClient()
        if not cliente.search_registered_models(f"name='{NOMBRE}'"):
            cliente.create_registered_model(NOMBRE)
        return cliente.create_model_version(NOMBRE, vuelta.info.artifact_uri, vuelta.info.run_id).version


def en_produccion(cliente, val):
    """El que sirve hoy, medido con los mismos datos que el candidato."""
    try:
        v = cliente.get_model_version_by_alias(NOMBRE, "produccion")
    except mlflow.MlflowException:
        return None, None
    ruta = mlflow.artifacts.download_artifacts(run_id=v.run_id, artifact_path="envios.skops")
    modelo = sio.load(ruta, trusted=sio.get_untrusted_types(file=ruta))      # lo hemos guardado nosotros
    return v.version, average_precision_score(val.tarde, modelo.predict_proba(val[COLUMNAS])[:, 1])


def desplegar(version):
    """Deja en una carpeta todo lo que el servicio necesita, con su ficha."""
    DESTINO.mkdir(parents=True, exist_ok=True)
    shutil.copy("modelos/envios.skops", DESTINO)
    if Path("modelos/cajas.onnx").exists():
        shutil.copy("modelos/cajas.onnx", DESTINO)
    tipos = sio.get_untrusted_types(file=DESTINO / "envios.skops")
    ficha = {"version": f"{NOMBRE}-{version}", "corte": CORTE, "tipos_de_confianza": tipos}
    (DESTINO / "ficha.json").write_text(json.dumps(ficha))


def main(receta="arboles"):
    mlflow.set_tracking_uri(os.getenv("MLFLOW_TRACKING_URI", "sqlite:///modelos/mlflow.db"))
    mlflow.set_experiment("envios")
    entreno, val, _ = envios()
    modelo, notas = entrenar(receta, entreno, val)
    version = apuntar(receta, modelo, notas, entreno)
    cliente = MlflowClient()
    vieja, ap = en_produccion(cliente, val)
    print(f"candidato v{version} ({receta}) AP {notas['ap']:.3f} · en producción", f"v{vieja} AP {ap:.3f}" if vieja else "nadie")
    if vieja and notas["ap"] < ap + MARGEN:
        print("no entra: no mejora lo suficiente")
        return 0
    cliente.set_registered_model_alias(NOMBRE, "produccion", version)
    desplegar(version)
    print(f"entra la v{version}")
    return 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
