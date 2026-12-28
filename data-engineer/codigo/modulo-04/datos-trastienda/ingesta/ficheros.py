"""Ingesta de los ficheros del día de Trastienda a Parquet, con tipos declarados."""
import csv
import json
import re
from decimal import Decimal
from pathlib import Path

import pyarrow as pa
import pyarrow.parquet as pq

ESQUEMA_LINEAS = pa.schema([
    ("pedido_id", pa.int64()),
    ("linea", pa.int16()),
    ("producto_id", pa.int32()),
    ("cantidad", pa.int32()),
    ("precio_unitario_centimos", pa.int64()),
    ("descuento_centimos", pa.int64()),
])

ESQUEMA_PRODUCTOS = pa.schema([
    ("producto_id", pa.int32()),
    ("sku", pa.string()),
    ("nombre", pa.string()),
    ("categoria_id", pa.int32()),
    ("precio_centimos", pa.int64()),
    ("activo", pa.bool_()),
    ("actualizado_en", pa.string()),
])


COLUMNAS_LINEAS = {"pedido_id", "linea", "producto_id", "cantidad", "precio_unitario", "descuento"}


def a_centimos(euros):
    """'12.50' -> 1250. Solo admite euros con punto, dos decimales y sin signo."""
    if not re.fullmatch(r"\d+\.\d{2}", euros):
        raise ValueError(f"importe no válido: {euros!r}")
    return int(Decimal(euros) * 100)


def leer_lineas(ruta):
    """Devuelve (filas válidas sin repetir, filas rechazadas)."""
    buenas, vistas, rechazadas = [], set(), []
    with open(ruta, newline="", encoding="utf-8") as f:
        lector = csv.DictReader(f)
        faltan = COLUMNAS_LINEAS - set(lector.fieldnames or [])
        if faltan:
            raise ValueError(f"faltan columnas: {sorted(faltan)}")
        for fila in lector:
            try:
                cantidad = int(fila["cantidad"])
                if cantidad <= 0:
                    raise ValueError("cantidad no positiva")
                valida = (int(fila["pedido_id"]), int(fila["linea"]), int(fila["producto_id"]),
                          cantidad, a_centimos(fila["precio_unitario"]), a_centimos(fila["descuento"]))
            except ValueError:
                rechazadas.append(fila)
                continue
            if valida not in vistas:
                vistas.add(valida)
                buenas.append(dict(zip(ESQUEMA_LINEAS.names, valida)))
    return buenas, rechazadas


def leer_productos(ruta):
    with open(ruta, encoding="utf-8") as f:
        crudos = [json.loads(linea) for linea in f if linea.strip()]
    return [{"producto_id": p["producto_id"], "sku": p["sku"], "nombre": p["nombre"],
             "categoria_id": p["categoria_id"], "precio_centimos": a_centimos(p["precio"]),
             "activo": p["activo"], "actualizado_en": p["actualizado_en"]} for p in crudos]


def escribir(filas, esquema, destino):
    destino.parent.mkdir(parents=True, exist_ok=True)
    pq.write_table(pa.Table.from_pylist(filas, schema=esquema), destino)


def ingerir_dia(dia, export=Path("export"), lago=Path("lake/raw")):
    buenas, rechazadas = leer_lineas(export / dia / "lineas_pedido.csv")
    escribir(buenas, ESQUEMA_LINEAS, lago / "csv_lineas" / f"fecha={dia}" / "lineas.parquet")
    productos = leer_productos(export / dia / "productos.jsonl")
    escribir(productos, ESQUEMA_PRODUCTOS, lago / "jsonl_productos" / f"fecha={dia}" / "productos.parquet")
    return len(buenas), len(rechazadas), len(productos)


if __name__ == "__main__":
    import sys
    print(ingerir_dia(sys.argv[1]))
