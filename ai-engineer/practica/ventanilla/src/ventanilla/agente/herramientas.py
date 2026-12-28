"""Las cuatro herramientas que ve el modelo y el despachador que las ejecuta."""

import json
from collections.abc import Callable
from typing import Any, NamedTuple

from anthropic.types import ToolParam

from ventanilla.agente import tramites
from ventanilla.agente.tramites import Conexion, NoSePuede
from ventanilla.buscador.palabras import por_palabras

TRAMITES = ["cambio_de_grupo", "certificado", "beca", "devolucion", "titulo", "anulacion_de_matricula"]
ID = {"type": "string", "pattern": "^SOL-[0-9]{4}$", "description": "Por ejemplo SOL-0012."}


def esquema(obligatorios: list[str], **propiedades: dict[str, Any]) -> dict[str, Any]:
    return {"type": "object", "properties": propiedades, "required": obligatorios, "additionalProperties": False}


TOOLS: list[ToolParam] = [
    {"name": "normativa_buscar", "strict": True,
     "description": "Busca en la normativa vigente de la universidad: plazos, requisitos, tasas y formularios. "
                    "Devuelve hasta 3 artículos con su código. Úsala antes de contestar cualquier duda sobre normas.",
     "input_schema": esquema(["consulta"], consulta={"type": "string", "description": "La duda, con sus palabras."})},
    {"name": "solicitud_buscar", "strict": True,
     "description": "Enseña las solicitudes que ha presentado el estudiante de esta conversación, con su estado y su "
                    "fecha. Úsala para saber cómo va un trámite o para encontrar su identificador.",
     "input_schema": esquema([], pagina={"type": "integer", "description": "1 si no se dice."})},
    {"name": "solicitud_crear", "strict": True,
     "description": "Crea una solicitud nueva a nombre del estudiante de esta conversación. No la uses para "
                    "preguntar por una que ya existe.",
     "input_schema": esquema(["tramite", "detalle"], tramite={"type": "string", "enum": TRAMITES},
                             detalle={"type": "string", "description": "Qué pide y por qué, en una frase."})},
    {"name": "solicitud_anular", "strict": True,
     "description": "Anula una solicitud abierta del estudiante. No se puede deshacer. Necesita el identificador: "
                    "si no lo tienes, búscalo antes.",
     "input_schema": esquema(["solicitud_id"], solicitud_id=ID)},
]


class Resultado(NamedTuple):
    texto: str
    error: bool = False


Despachador = Callable[[str, dict[str, Any], str], Resultado]


def despachador(con: Conexion, estudiante: str) -> Despachador:
    """`estudiante` sale de la sesión iniciada. El modelo no lo elige."""

    def ejecutar(nombre: str, args: dict[str, Any], llamada: str) -> Resultado:
        try:
            match nombre:
                case "normativa_buscar":
                    encontrados = por_palabras(con, args["consulta"], 3)
                    if not encontrados:
                        return Resultado("Nada en la normativa. Prueba con otras palabras, por ejemplo «plazo de becas».")
                    return como_json([{"id": f.id, "seccion": f.seccion, "texto": f.texto} for f in encontrados])
                case "solicitud_buscar":
                    return como_json(tramites.buscar(con, estudiante, args.get("pagina", 1)))
                case "solicitud_crear":
                    nueva = tramites.crear(con, estudiante, args["tramite"], args["detalle"], clave=llamada)
                    return Resultado(f"Creada la solicitud {nueva}.")
                case "solicitud_anular":
                    return Resultado(tramites.anular(con, args["solicitud_id"], estudiante))
                case _:
                    return Resultado(f"No existe la herramienta {nombre}. Hay: {', '.join(t['name'] for t in TOOLS)}.", True)
        except NoSePuede as e:
            return Resultado(str(e), True)
        except (KeyError, TypeError) as e:
            return Resultado(f"Argumentos incorrectos para {nombre}: {e}. Revisa el esquema.", True)

    return ejecutar


def como_json(datos: Any) -> Resultado:
    return Resultado(json.dumps(datos, ensure_ascii=False))
