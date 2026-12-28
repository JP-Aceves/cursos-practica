from functools import lru_cache

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Ajustes(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="VENTANILLA_")

    clave: SecretStr
    base_url: str = "http://127.0.0.1:8100"
    limite_s: float = 30.0


@lru_cache
def leer_ajustes() -> Ajustes:
    return Ajustes()
