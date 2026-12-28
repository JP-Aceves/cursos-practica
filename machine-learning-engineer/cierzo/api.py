"""El servicio: recibe un envío o una foto y contesta con el modelo que esté en producción."""
import io
import json
import logging
import os
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

import numpy as np
import onnxruntime as ort
import pandas as pd
import skops.io as sio
from fastapi import FastAPI, HTTPException, Request
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field

CARPETA = Path(os.getenv("MODELOS", "modelos/produccion"))
CLASES = ["bien", "golpe", "abierta", "mojada"]
MEDIA, DESV = np.array([0.485, 0.456, 0.406]), np.array([0.229, 0.224, 0.225])
registro = logging.getLogger("cierzo")
logging.basicConfig(level=logging.INFO, format="%(message)s")


class Envio(BaseModel):
    centro: Literal["Zaragoza", "Madrid", "Barcelona", "Sevilla", "Bilbao"]
    km: float = Field(gt=0, le=1500)
    kilos: float = Field(gt=0, le=70)
    hora: float = Field(ge=0, lt=24)
    lluvia_mm: float = Field(ge=0, le=300)
    carga: float = Field(ge=0, le=2)


class Riesgo(BaseModel):
    id: str
    prob_tarde: float
    avisar: bool
    version: str


@asynccontextmanager
async def arranque(app):
    """Los modelos se cargan una vez. Si falta uno, el servicio no arranca."""
    ficha = json.loads((CARPETA / "ficha.json").read_text())
    app.state.ficha = ficha
    app.state.envios = sio.load(CARPETA / "envios.skops", trusted=ficha["tipos_de_confianza"])
    app.state.fotos = ort.InferenceSession(str(CARPETA / "cajas.onnx"), providers=["CPUExecutionProvider"])
    yield


app = FastAPI(title="Cierzo", lifespan=arranque)


@app.get("/salud")
def salud():
    return {"bien": True, "version": app.state.ficha["version"]}


@app.post("/envios/riesgo")
def riesgo(envio: Envio) -> Riesgo:
    inicio = time.perf_counter()
    p = float(app.state.envios.predict_proba(pd.DataFrame([envio.model_dump()]))[0, 1])
    r = Riesgo(id=uuid.uuid4().hex, prob_tarde=round(p, 4), avisar=p >= app.state.ficha["corte"],
               version=app.state.ficha["version"])
    registro.info(json.dumps({"ms": round((time.perf_counter() - inicio) * 1000, 1), **envio.model_dump(), **r.model_dump()}))
    return r


def leer_foto(datos):
    """La misma preparación que en el entreno: 128 × 128, media y desviación."""
    try:
        foto = Image.open(io.BytesIO(datos)).convert("RGB").resize((128, 128), Image.Resampling.BILINEAR)
    except (UnidentifiedImageError, OSError) as e:
        raise HTTPException(415, "no es una foto que sepa leer") from e
    return ((np.asarray(foto) / 255 - MEDIA) / DESV).transpose(2, 0, 1)[None].astype("float32")


@app.post("/fotos/estado")
async def estado(peticion: Request):
    datos = await peticion.body()
    if len(datos) > 5_000_000:
        raise HTTPException(413, "la foto pasa de 5 MB")
    puntos = app.state.fotos.run(None, {"foto": leer_foto(datos)})[0][0]
    p = np.exp(puntos - puntos.max())
    p /= p.sum()
    return {"estado": CLASES[int(p.argmax())], "seguridad": round(float(p.max()), 3), "version": app.state.ficha["version"]}
