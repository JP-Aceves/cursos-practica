"""La misma pregunta sobre el origen en 3FN (PostgreSQL 18) y sobre la estrella (DuckDB)."""
import os
import statistics
import time

import duckdb
import psycopg

PUERTO = os.environ.get("TRASTIENDA_PUERTO_ORIGEN", "47300")
ORIGEN = f"postgresql://trastienda:trastienda@localhost:{PUERTO}/trastienda"

OLTP = """
SELECT n1.nombre AS categoria, t.ciudad, sum(l.cantidad * l.precio_unitario_centimos - l.descuento_centimos) AS importe_centimos
FROM pedidos AS p
JOIN lineas_pedido AS l USING (pedido_id)
JOIN productos AS pr USING (producto_id)
JOIN categorias AS n3 ON n3.categoria_id = pr.categoria_id
JOIN categorias AS n2 ON n2.categoria_id = n3.categoria_padre_id
JOIN categorias AS n1 ON n1.categoria_id = n2.categoria_padre_id
JOIN tiendas AS t ON t.tienda_id = p.tienda_id
WHERE p.creado_en >= timestamptz '2026-01-01 00:00 Europe/Madrid'
  AND p.creado_en < timestamptz '2027-01-01 00:00 Europe/Madrid'
GROUP BY n1.nombre, t.ciudad
"""
ESTRELLA = """
SELECT p.categoria, t.ciudad, sum(f.importe_centimos) AS importe_centimos
FROM fct_lineas_pedido AS f
JOIN dim_fecha AS d USING (fecha_sk)
JOIN dim_producto AS p USING (producto_sk)
JOIN dim_tienda AS t USING (tienda_sk)
WHERE d.anio = 2026
GROUP BY p.categoria, t.ciudad
"""


def mediana(ejecutar) -> tuple[float, int]:
    ejecutar()  # calentamiento
    tiempos = []
    for _ in range(7):
        t0 = time.perf_counter()
        filas = ejecutar()
        tiempos.append((time.perf_counter() - t0) * 1000)
    return statistics.median(tiempos), len(filas)


if __name__ == "__main__":
    with psycopg.connect(ORIGEN) as pg:
        ms, n = mediana(lambda: pg.execute(OLTP).fetchall())
        total_pg = sum(f[2] for f in pg.execute(OLTP).fetchall())
    print(f"PostgreSQL 18, 3FN: {ms:.1f} ms, {n} filas, total {total_pg}")
    con = duckdb.connect("almacen.duckdb", read_only=True)
    ms, n = mediana(lambda: con.execute(ESTRELLA).fetchall())
    total_d = sum(f[2] for f in con.execute(ESTRELLA).fetchall())
    print(f"DuckDB 2.0, estrella: {ms:.1f} ms, {n} filas, total {total_d}")
