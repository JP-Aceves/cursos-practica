"""Vuelca las tablas del origen de Trastienda a Parquet, tal cual, en lake/raw/origen/."""
import os
import sys
import tempfile
from pathlib import Path

import duckdb
import psycopg

PUERTO = os.environ.get("TRASTIENDA_PUERTO_ORIGEN", "47300")
ORIGEN = f"postgresql://trastienda:trastienda@localhost:{PUERTO}/trastienda"
TABLAS = ["tiendas", "categorias", "productos", "clientes", "pedidos",
          "lineas_pedido", "envios", "devoluciones"]


def volcar(fecha_carga: str, destino: Path = Path("lake/raw/origen")) -> None:
    with psycopg.connect(ORIGEN) as con, tempfile.TemporaryDirectory() as tmp:
        for tabla in TABLAS:
            csv = Path(tmp) / f"{tabla}.csv"
            with csv.open("wb") as f, con.cursor().copy(
                f"COPY {tabla} TO STDOUT WITH (FORMAT csv, HEADER)"
            ) as copia:
                for bloque in copia:
                    f.write(bloque)
            salida = destino / tabla / f"fecha_carga={fecha_carga}"
            salida.mkdir(parents=True, exist_ok=True)
            duckdb.sql(
                f"COPY (SELECT * FROM read_csv('{csv}')) "
                f"TO '{salida / (tabla + '.parquet')}' (FORMAT parquet)"
            )
            print(tabla, duckdb.sql(
                f"SELECT count(*) FROM read_parquet('{salida / (tabla + '.parquet')}')"
            ).fetchall()[0][0])


if __name__ == "__main__":
    volcar(sys.argv[1])
