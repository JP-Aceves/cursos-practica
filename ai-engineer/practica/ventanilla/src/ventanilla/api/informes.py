"""Trabajo largo: se acepta ahora, se termina después y un aviso firmado dice que ya está."""

import json
import logging
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field, ValidationError
from standardwebhooks import Webhook, WebhookVerificationError

from ventanilla.api.almacen import Informe
from ventanilla.api.chat import AlmacenDep
from ventanilla.api.usuarios import AjustesDep, Usuario

registro = logging.getLogger(__name__)
rutas = APIRouter(tags=["informes"])


class Encargo(BaseModel):
    tema: str = Field(min_length=3, max_length=200)


class Aviso(BaseModel):
    tipo: Literal["informe.listo", "informe.fallido"]
    informe: str
    texto: str = ""


@rutas.post("/informes", status_code=202)
async def encargar(e: Encargo, usuario: Usuario, almacen: AlmacenDep) -> Informe:
    """Devuelve el id enseguida. Quien lo escribe es otro proceso, que avisará al terminar."""
    informe = Informe(id=uuid4().hex, usuario=usuario, tema=e.tema, estado="en marcha")
    almacen.informes[informe.id] = informe
    return informe


@rutas.get("/informes/{id}")
async def ver(id: str, usuario: Usuario, almacen: AlmacenDep) -> Informe:
    informe = almacen.informe(usuario, id)
    if informe is None:
        raise HTTPException(404, "No encuentro ese informe.")
    return informe


async def aviso_firmado(request: Request, ajustes: AjustesDep) -> tuple[str, Aviso]:
    """Comprueba la firma sobre los bytes que llegaron, antes de leer el JSON."""
    cuerpo = await request.body()
    try:
        Webhook(ajustes.aviso_secreto.get_secret_value()).verify(cuerpo, dict(request.headers))
        return request.headers["webhook-id"], Aviso.model_validate(json.loads(cuerpo))
    except WebhookVerificationError:
        raise HTTPException(401, "Firma no válida.") from None
    except ValidationError:
        raise HTTPException(422, "Aviso que no entiendo.") from None


@rutas.post("/avisos", status_code=202)
async def recibir(firmado: Annotated[tuple[str, Aviso], Depends(aviso_firmado)],
                  almacen: AlmacenDep) -> dict[str, str]:
    id_aviso, aviso = firmado
    if id_aviso in almacen.avisos:
        return {"resultado": "repetido"}
    almacen.avisos.add(id_aviso)
    informe = almacen.informes.get(aviso.informe)
    if informe is None or informe.estado != "en marcha":
        registro.warning("aviso para un informe que no espera nada: %s", aviso.informe)
        return {"resultado": "sin efecto"}
    estado: Literal["listo", "fallido"] = "listo" if aviso.tipo == "informe.listo" else "fallido"
    almacen.informes[aviso.informe] = informe.model_copy(update={"estado": estado, "texto": aviso.texto})
    return {"resultado": "hecho"}
