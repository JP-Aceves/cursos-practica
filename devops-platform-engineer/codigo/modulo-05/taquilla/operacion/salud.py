# /// script
# requires-python = ">=3.14"
# dependencies = []
# ///
"""salud: comprueba los servicios de Taquilla que lista un JSON.

Escribe una línea JSON por servicio. Sale con 0 si todo responde,
1 si algo falla y 2 si se usa mal o el JSON no vale.
"""

import argparse
import json
import os
import socket
import sys
import tempfile
import time
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen


def comprobar_http(url: str, plazo: float, esperado: str) -> tuple[bool, str]:
    try:
        with urlopen(url, timeout=plazo) as respuesta:
            cuerpo = respuesta.read()  # un 4xx o 5xx lanza HTTPError
        if esperado and json.loads(cuerpo).get("estado") != esperado:
            return False, f"el cuerpo no dice estado={esperado}"
    except (OSError, ValueError) as error:
        return False, str(error)
    return True, "respondió"


def conversar(destino: str, plazo: float, orden: bytes | None) -> str:
    host, _, puerto = destino.rpartition(":")
    with socket.create_connection(
        (host, int(puerto)), timeout=plazo
    ) as conexion:
        if orden is None:
            return ""
        conexion.sendall(orden + b"\r\n")
        linea = conexion.makefile("rb").readline()
        return linea.decode().rstrip("\r\n")


def comprobar_tcp(destino: str, plazo: float) -> tuple[bool, str]:
    try:
        conversar(destino, plazo, None)
    except OSError:
        return False, f"sin conexión (plazo {plazo:g} s)"
    return True, "puerto abierto"


def comprobar_redis(destino: str, plazo: float) -> tuple[bool, str]:
    try:
        respuesta = conversar(destino, plazo, b"PING")
    except OSError:
        return False, f"sin respuesta a PING (plazo {plazo:g} s)"
    if respuesta != "+PONG":
        return False, f"respondió '{respuesta}' a PING"
    return True, "PONG"


def comprobar(url: str, plazo: float, esperado: str) -> tuple[bool, str]:
    esquema = urlsplit(url).scheme
    destino = url.split("://", 1)[-1]
    if esquema in ("http", "https"):
        return comprobar_http(url, plazo, esperado)
    if esquema == "tcp":
        return comprobar_tcp(destino, plazo)
    if esquema == "redis":
        return comprobar_redis(destino, plazo)
    return False, "esquema desconocido"


def _fallo(mensaje: str) -> int:
    ahora = f"{datetime.now(UTC):%Y-%m-%dT%H:%M:%SZ}"
    print(f"{ahora} salud.py: {mensaje}", file=sys.stderr)
    return 2


def leer_servicios(ruta: Path) -> list[dict[str, object]]:
    try:
        servicios = json.loads(ruta.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        sys.exit(_fallo(f"no puedo leer {ruta}: {error}"))
    valido = isinstance(servicios, list) and all(
        isinstance(s, dict) and "nombre" in s and "url" in s
        for s in servicios
    )
    if not valido:
        sys.exit(_fallo(f"{ruta}: no es una lista con nombre y url"))
    return servicios


def linea(servicio: str, ok: bool, ms: int, detalle: str) -> str:
    ahora = f"{datetime.now(UTC):%Y-%m-%dT%H:%M:%SZ}"
    datos = {"ts": ahora, "servicio": servicio, "ok": ok, "ms": ms,
             "detalle": detalle}
    return json.dumps(datos, ensure_ascii=False, separators=(",", ":"))


def guardar(destino: Path, lineas: list[str]) -> None:
    """Escribe en un temporal y lo renombra: nunca queda a medias."""
    with tempfile.NamedTemporaryFile(
        "w", dir=destino.parent, delete=False, encoding="utf-8"
    ) as tmp:
        try:
            tmp.write("".join(f"{texto}\n" for texto in lineas))
        except BaseException:
            os.unlink(tmp.name)
            raise
    os.chmod(tmp.name, 0o644)
    os.replace(tmp.name, destino)


def main() -> int:
    analizador = argparse.ArgumentParser(prog="salud.py")
    analizador.add_argument(
        "-f", dest="archivo", type=Path,
        default=Path(__file__).with_name("servicios.json"),
        help="lista de servicios (por defecto, servicios.json)",
    )
    analizador.add_argument(
        "-o", dest="ultimo", type=Path,
        help="guarda además las líneas en este fichero, de golpe",
    )
    args = analizador.parse_args()  # el mal uso sale con 2

    lineas: list[str] = []
    fallos = 0
    for servicio in leer_servicios(args.archivo):
        inicio = time.perf_counter()
        ok, detalle = comprobar(
            str(servicio["url"]),
            float(servicio.get("timeout", 3)),
            str(servicio.get("estado", "")),
        )
        fallos += not ok
        ms = round((time.perf_counter() - inicio) * 1000)
        lineas.append(linea(str(servicio["nombre"]), ok, ms, detalle))
        print(lineas[-1], flush=True)

    if args.ultimo:
        guardar(args.ultimo, lineas)
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main())
