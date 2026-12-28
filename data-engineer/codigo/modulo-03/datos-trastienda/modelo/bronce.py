"""Bronze: los CSV exportados, tal cual y como texto, con su fichero y la hora de carga."""
import shutil
import sys
from pathlib import Path

import duckdb

TABLAS = ["pedidos", "lineas_pedido", "clientes"]


def cargar_bronce(dias: list[str], destino: str = "lake/raw/ficheros") -> None:
    for tabla in TABLAS:
        for dia in dias:
            salida = Path(destino) / tabla / f"fecha={dia}"
            shutil.rmtree(salida, ignore_errors=True)  # repetir un día rehace solo su partición
            salida.mkdir(parents=True)
            duckdb.sql(f"""
                COPY (
                    SELECT * EXCLUDE (filename), filename AS _fichero, now() AS _cargado_en
                    FROM read_csv('export/{dia}/{tabla}.csv', all_varchar = true, filename = true)
                ) TO '{salida / (tabla + '.parquet')}' (FORMAT parquet)
            """)
        filas = duckdb.sql(
            f"SELECT count(*) FROM read_parquet('{destino}/{tabla}/*/*.parquet', union_by_name = true)"
        ).fetchall()[0][0]
        print(tabla, filas, "filas en bronze")


if __name__ == "__main__":
    cargar_bronce(sys.argv[1:])
