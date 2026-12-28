"""Ingesta de la API de Trastienda: un intervalo de actualización a Parquet."""
import os
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq
import requests

API = os.environ.get("TRASTIENDA_API", "http://localhost:47301/api/v1")
TOKEN = os.environ.get("TRASTIENDA_TOKEN", "tk_prueba_trastienda_2026")

ESQUEMA_PEDIDOS = pa.schema([
    ("pedido_id", pa.int64()),
    ("cliente_id", pa.int64()),
    ("tienda_id", pa.int16()),
    ("canal", pa.string()),
    ("estado", pa.string()),
    ("cupon", pa.string()),
    ("creado_en", pa.timestamp("us", tz="UTC")),
    ("actualizado_en", pa.timestamp("us", tz="UTC")),
    ("lineas", pa.list_(pa.struct([
        ("linea", pa.int16()),
        ("producto_id", pa.int32()),
        ("cantidad", pa.int32()),
        ("precio_unitario_centimos", pa.int64()),
        ("descuento_centimos", pa.int64()),
    ]))),
])


def pedir(sesion, url, params, intentos=5):
    """GET con timeout; reintenta el 429, los 5xx y los timeouts, no los 4xx."""
    for intento in range(1, intentos + 1):
        try:
            r = sesion.get(url, params=params, timeout=(3.05, 10))
        except (requests.Timeout, requests.ConnectionError):
            time.sleep(0.2 * 2**intento)
            continue
        if r.status_code == 429:
            time.sleep(int(r.headers.get("Retry-After", "1")))
        elif r.status_code >= 500:
            time.sleep(0.2 * 2**intento)
        else:
            r.raise_for_status()
            return r.json()
    raise RuntimeError(f"{intentos} intentos sin éxito: {url}")


def paginas(sesion, ruta, desde, hasta, page_size=100, base=None):
    """Recorre las páginas hasta que una viene vacía; no se fía de total_pages."""
    pagina = 1
    while True:
        datos = pedir(sesion, f"{base or API}/{ruta}", {
            "updated_from": desde, "updated_to": hasta,
            "page": pagina, "page_size": page_size,
        })
        if not datos["items"]:
            return
        yield from datos["items"]
        pagina += 1


def ingerir_pedidos(dia, lago=Path("lake/raw")):
    """Escribe lake/raw/api_pedidos/fecha=<dia>/pedidos.parquet con el día UTC."""
    inicio = datetime.fromisoformat(dia).replace(tzinfo=timezone.utc)
    sesion = requests.Session()
    sesion.headers["Authorization"] = f"Bearer {TOKEN}"
    filas = list(paginas(sesion, "pedidos", inicio.isoformat(),
                         (inicio + timedelta(days=1)).isoformat()))
    destino = lago / "api_pedidos" / f"fecha={dia}"
    destino.mkdir(parents=True, exist_ok=True)
    tabla = pa.Table.from_pylist(
        [{**f, "creado_en": datetime.fromisoformat(f["creado_en"]),
          "actualizado_en": datetime.fromisoformat(f["actualizado_en"])} for f in filas],
        schema=ESQUEMA_PEDIDOS)
    pq.write_table(tabla, destino / "pedidos.parquet")
    return len(filas)


if __name__ == "__main__":
    import sys
    print(ingerir_pedidos(sys.argv[1]))
