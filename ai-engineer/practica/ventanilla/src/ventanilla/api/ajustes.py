"""Los ajustes del servidor. Si falta un secreto, no arranca."""

from functools import lru_cache

from pydantic import Field, SecretStr

from ventanilla.config import Ajustes


class AjustesApi(Ajustes):
    modelo: str = "claude-haiku-5-5"
    openai_clave: SecretStr | None = None       # sin ella no hay segundo proveedor
    openai_url: str = "http://127.0.0.1:8100"
    modelo_respaldo: str = "gpt-6-luna"
    jwt_secreto: SecretStr = Field(min_length=32)
    aviso_secreto: SecretStr = Field(min_length=20)
    origenes: tuple[str, ...] = ("http://localhost:5173",)
    tope_diario: float = 0.50


@lru_cache
def leer_ajustes_api() -> AjustesApi:
    return AjustesApi()
