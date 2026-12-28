"""La misma consulta en PostgreSQL (filas) y en DuckDB (columnas): mediana de 7 ejecuciones."""
import statistics
import time

import duckdb
import psycopg

CONSULTA = """
SELECT tienda_id, sum(importe_centimos) AS ventas_centimos
FROM {tabla}
WHERE fecha >= '2026-01-01' AND fecha < '2027-01-01'
GROUP BY tienda_id
ORDER BY tienda_id
"""


def mediana_ms(ejecutar):
    ejecutar()  # calentamiento: la primera ejecución llena la caché
    tiempos = []
    for _ in range(7):
        inicio = time.perf_counter()
        filas = ejecutar()
        tiempos.append((time.perf_counter() - inicio) * 1000)
    return statistics.median(tiempos), filas


with psycopg.connect("postgresql://datos:datos_prueba@localhost:47310/datos") as pg:
    ms, filas = mediana_ms(lambda: pg.execute(CONSULTA.format(tabla="ventas_linea")).fetchall())
    print(f"PostgreSQL 18: {ms:.1f} ms, {len(filas)} filas")

duck = duckdb.connect()
tabla = "read_parquet('lake/raw/ventas_linea/ventas_linea.parquet')"
ms, filas = mediana_ms(lambda: duck.execute(CONSULTA.format(tabla=tabla)).fetchall())
print(f"DuckDB {duckdb.__version__}: {ms:.1f} ms, {len(filas)} filas")
