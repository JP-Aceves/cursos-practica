"""Las herramientas de Ventanilla como servidor MCP, por entrada estándar.

El estudiante llega en una variable de entorno que pone quien arranca el servidor, no el modelo.
"""

import logging
import os
import uuid

from mcp.server import MCPServer
from mcp_types import ToolAnnotations

from ventanilla.agente import tramites
from ventanilla.agente.tramites import NoSePuede, Tramite
from ventanilla.buscador.base import conectar
from ventanilla.buscador.palabras import por_palabras

logging.basicConfig(level=logging.INFO)     # escribe en stderr; stdout es del protocolo
log = logging.getLogger("ventanilla.mcp")
mcp = MCPServer("ventanilla", instructions="Trámites y normativa de la secretaría.")
LEE = ToolAnnotations(read_only_hint=True)


def estudiante() -> str:
    return os.environ["VENTANILLA_ESTUDIANTE"]


@mcp.tool(annotations=LEE)
def normativa_buscar(consulta: str) -> list[dict[str, str]]:
    """Busca en la normativa vigente: plazos, requisitos, tasas y formularios. Devuelve hasta 3 artículos."""
    log.info("normativa_buscar %r", consulta)
    with conectar() as con:
        return [{"id": f.id, "seccion": f.seccion, "texto": f.texto} for f in por_palabras(con, consulta, 3)]


@mcp.tool(annotations=LEE)
def solicitud_buscar(pagina: int = 1) -> list[dict[str, str]]:
    """Enseña las solicitudes que ha presentado el estudiante, con su estado, su fecha y su identificador."""
    with conectar() as con:
        return tramites.buscar(con, estudiante(), pagina)


@mcp.tool()
def solicitud_crear(tramite: Tramite, detalle: str) -> str:
    """Crea una solicitud nueva a nombre del estudiante. No la uses para preguntar por una que ya existe."""
    with conectar() as con:
        return f"Creada la solicitud {tramites.crear(con, estudiante(), tramite, detalle, uuid.uuid4().hex)}."


@mcp.tool(annotations=ToolAnnotations(destructive_hint=True))
def solicitud_anular(solicitud_id: str) -> str:
    """Anula una solicitud abierta del estudiante. No se puede deshacer. Necesita el identificador."""
    with conectar() as con:
        try:
            return tramites.anular(con, solicitud_id, estudiante())
        except NoSePuede as e:
            return f"Error: {e}"


@mcp.resource("normativa://{articulo}")
def articulo(articulo: str) -> str:
    """Un artículo entero por su código, por ejemplo NM-2026.6"""
    with conectar() as con:
        fila = con.execute("SELECT seccion, texto FROM fragmentos WHERE id = %s", (articulo.replace(".", "#"),)).fetchone()
    return f"{fila['seccion']}\n{fila['texto']}" if fila else "No existe ese artículo."


@mcp.prompt()
def resumir_tramite(tramite: str) -> str:
    """Pide un resumen de un trámite para quien no lo conoce."""
    return f"Explica en cinco líneas cómo se hace el trámite «{tramite}» y qué plazo tiene. Cita el artículo."


if __name__ == "__main__":
    mcp.run(transport="stdio")
