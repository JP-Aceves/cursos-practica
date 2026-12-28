"""Carga la historia de Trastienda en lake/raw/: lo que el DAG habría ingerido día a día desde el principio.

Uso: python -m ingesta.historia 2025-01-01 2026-10-31 2024-01-01
Los dos primeros son el rango de ficheros; el tercero, desde cuándo se vuelcan clientes y productos.
Exporta cada día con `trastienda exportar` y lo carga con las mismas funciones que el DAG.
"""
import os
import subprocess
import sys
from datetime import date, datetime, time, timedelta
from pathlib import Path

import psycopg

from ingesta import tareas
from ingesta.ventanas import MADRID

LAGO = Path("lake/raw")
EXPORT = Path("export")
COMPOSE = ["docker", "compose", "-p", os.environ.get("TRASTIENDA_PROYECTO", "de-trastienda"),
           "-f", "trastienda/compose.yaml"]
ORIGEN = os.environ.get("TRASTIENDA_ORIGEN_URL", "postgresql://trastienda:trastienda@localhost:47300/trastienda")
FICHEROS = ("pedidos.csv", "lineas_pedido.csv", "clientes.csv", "productos.jsonl")


class Origen:
    """Lo mínimo que `volcar_operativa` espera de un hook: una conexión."""

    def get_conn(self):
        return psycopg.connect(ORIGEN)


def dias(desde: date, hasta: date):
    while desde <= hasta:
        yield desde
        desde += timedelta(days=1)


def exportar(desde: date, hasta: date) -> None:
    """Todos los días en una sola orden dentro del contenedor, para no pagar un `exec` por día."""
    lista = " ".join(d.isoformat() for d in dias(desde, hasta))
    bucle = f"for d in {lista}; do trastienda exportar --dia $d > /dev/null; done"
    subprocess.run([*COMPOSE, "exec", "-T", "api", "sh", "-c", bucle], check=True)


def main(desde: date, hasta: date, operativa_desde: date | None = None) -> None:
    exportar(desde, hasta)
    for dia in dias(desde, hasta):
        for nombre in FICHEROS:
            if (EXPORT / dia.isoformat() / nombre).exists():
                tareas.cargar_fichero(EXPORT, nombre, dia.isoformat(), LAGO)
    origen = Origen()
    for dia in dias(operativa_desde or desde, hasta):
        inicio = datetime.combine(dia, time(), MADRID)
        fin = datetime.combine(dia + timedelta(days=1), time(), MADRID)
        for tabla in tareas.TABLAS_OPERATIVA:
            tareas.volcar_operativa(origen, tabla, inicio, fin, LAGO, dia.isoformat())


if __name__ == "__main__":
    extra = date.fromisoformat(sys.argv[3]) if len(sys.argv) > 3 else None
    main(date.fromisoformat(sys.argv[1]), date.fromisoformat(sys.argv[2]), extra)
