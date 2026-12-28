"""Quién pregunta. El token lo firma el servidor y caduca."""

from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ventanilla.api.ajustes import AjustesApi, leer_ajustes_api

AjustesDep = Annotated[AjustesApi, Depends(leer_ajustes_api)]
portador = HTTPBearer(auto_error=False)


def crear_token(usuario: str, secreto: str, minutos: int = 30) -> str:
    return jwt.encode({"sub": usuario, "exp": datetime.now(UTC) + timedelta(minutes=minutos)}, secreto, "HS256")


def quien(ajustes: AjustesDep, credencial: Annotated[HTTPAuthorizationCredentials | None, Depends(portador)]) -> str:
    try:
        if credencial is None:
            raise jwt.InvalidTokenError
        datos = jwt.decode(credencial.credentials, ajustes.jwt_secreto.get_secret_value(), algorithms=["HS256"],
                           options={"require": ["exp", "sub"]})
    except jwt.InvalidTokenError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Identifícate de nuevo.",
                            headers={"WWW-Authenticate": "Bearer"}) from None
    return str(datos["sub"])


Usuario = Annotated[str, Depends(quien)]
