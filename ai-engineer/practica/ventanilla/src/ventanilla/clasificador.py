import httpx2

from ventanilla.modelos import Etiqueta


def clasificar(cliente: httpx2.Client, texto: str) -> Etiqueta:
    respuesta = cliente.post("/clasificar", json={"texto": texto})
    respuesta.raise_for_status()
    return Etiqueta.model_validate_json(respuesta.text)


def primera_linea(texto: str | None) -> str:
    if not texto:
        return ""
    return texto.splitlines()[0]
