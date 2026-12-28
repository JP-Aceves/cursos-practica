"""Compás en línea: la nota de un socio cuando recepción pregunta."""

import os
import threading
import time
from contextlib import asynccontextmanager
from typing import Annotated, Literal

import mlflow
import pandas as pd
from fastapi import FastAPI, HTTPException, Request, Response
from prometheus_client import (
    CONTENT_TYPE_LATEST,
    Counter,
    Gauge,
    Histogram,
    generate_latest,
)
from pydantic import BaseModel, ConfigDict, Field

from compas.datos import RASGOS

MODELO = os.environ.get("COMPAS_MODELO", "models:/compas-bajas@produccion")

PETICIONES = Counter("compas_peticiones", "Peticiones por resultado", ["codigo"])
TARDANZA = Histogram(
    "compas_tardanza_segundos",
    "Lo que tarda en contestar",
    buckets=(0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1),
)
NOTAS = Histogram(
    "compas_nota", "Notas que da el modelo", buckets=(0.02, 0.05, 0.1, 0.2, 0.4, 0.7, 1)
)
VERSION = Gauge("compas_modelo", "El modelo que contesta", ["version"])

estado: dict = {}


def cargar() -> None:
    try:
        m = mlflow.pyfunc.load_model(MODELO)
        # La primera respuesta es la más lenta: que no le toque a nadie.
        m.predict(m.input_example)
    except Exception as e:  # noqa: BLE001
        print(f"no se puede cargar {MODELO}: {e}", flush=True)
        os._exit(1)  # vivo y sin modelo no sirve: que lo reinicien y se vea
    estado.update(modelo=m, version=MODELO.rsplit("/", 1)[-1])
    VERSION.labels(estado["version"]).set(1)


@asynccontextmanager
async def vida(app: FastAPI):
    threading.Thread(target=cargar, daemon=True).start()
    yield


app = FastAPI(title="Compás", lifespan=vida)


class Socio(BaseModel):
    model_config = ConfigDict(extra="forbid")

    centro: Annotated[int, Field(ge=1, le=14)]
    edad: Annotated[int, Field(ge=14, le=100)]
    plan: Literal["basica", "completa", "familiar"]
    cuota: Annotated[float, Field(ge=10, le=100)]
    meses: Annotated[float, Field(ge=0)]
    visitas_4s: Annotated[int, Field(ge=0, le=84)]
    visitas_previas_4s: Annotated[int, Field(ge=0, le=84)]
    dias_sin_venir: Annotated[int, Field(ge=0, le=90)]
    pagos_fallidos: Annotated[int, Field(ge=0)]


class Respuesta(BaseModel):
    nota: float
    version: str


@app.middleware("http")
async def medir(peticion: Request, seguir):
    if peticion.url.path != "/nota":
        return await seguir(peticion)
    t = time.perf_counter()
    codigo = "500"
    try:
        r = await seguir(peticion)
        codigo = str(r.status_code)
        return r
    finally:
        TARDANZA.observe(time.perf_counter() - t)
        PETICIONES.labels(codigo).inc()


@app.post("/nota")
def nota(s: Socio) -> Respuesta:
    if "modelo" not in estado:
        raise HTTPException(503, "el modelo aún no está cargado")
    fila = pd.DataFrame([s.model_dump()])[RASGOS]
    n = float(estado["modelo"].predict(fila)[0, 1])
    NOTAS.observe(n)
    return Respuesta(nota=round(n, 4), version=estado["version"])


@app.get("/vivo")
def vivo() -> dict:
    return {"vivo": True}


@app.get("/listo")
def listo(r: Response) -> dict:
    r.status_code = 200 if "modelo" in estado else 503
    return {"listo": "modelo" in estado, "version": estado.get("version")}


@app.get("/metrics")
def metricas() -> Response:
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
