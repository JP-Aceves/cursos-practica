from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class Etiqueta(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tema: Literal["matricula", "becas", "titulos", "otro"]
    urgente: bool
    seguridad: float = Field(ge=0, le=1)
