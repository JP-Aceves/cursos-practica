"""Un lago de juguete con las formas de lake/raw/ y algún defecto, para que la CI ejecute dbt sin Trastienda."""
import sys
from pathlib import Path

import duckdb

raiz = Path(sys.argv[1] if len(sys.argv) > 1 else "../lake_ci/raw")
con = duckdb.connect()


def escribir(fuente: str, tabla: str, fecha: str, seleccion: str) -> None:
    carpeta = raiz / fuente / tabla / f"fecha={fecha}"
    carpeta.mkdir(parents=True, exist_ok=True)
    con.execute(f"COPY ({seleccion}) TO '{carpeta / (tabla + '.parquet')}' (FORMAT parquet)")


# Todo texto, como llega de los ficheros: un pedido repetido, una fecha dd/mm/aaaa y el canal con su nuevo nombre.
escribir("ficheros", "pedidos", "2026-11-01", """
    SELECT * FROM (VALUES
        ('1', '10', '1', 'web', NULL, 'pagado', NULL, '2026-11-01 09:00:00', '2026-11-01 09:05:00', 'p.csv', now()),
        ('1', '10', '1', 'web', NULL, 'pagado', NULL, '2026-11-01 09:00:00', '2026-11-01 09:05:00', 'p.csv', now()),
        ('2', '', '2', NULL, 'tienda', 'entregado', '', '01/11/2026 10:00:00', '01/11/2026 10:30:00', 'p.csv', now())
    ) AS t (pedido_id, cliente_id, tienda_id, canal, canal_venta, estado, cupon, creado_en, actualizado_en, _fichero,
            _cargado_en)""")
escribir("ficheros", "lineas_pedido", "2026-11-01", """
    SELECT * FROM (VALUES
        ('1', '1', '7', '2', '10.50', '1.00', 'l.csv', now()),
        ('1', '2', '8', 'dos', '5.00', '0.00', 'l.csv', now()),
        ('2', '1', '7', '1', '-3.00', '0.00', 'l.csv', now()),
        ('2', '2', '8', '1', '4.00', '0.00', 'l.csv', now())
    ) AS t (pedido_id, linea, producto_id, cantidad, precio_unitario, descuento, _fichero, _cargado_en)""")
escribir("operativa", "clientes", "2026-11-01", """
    SELECT 10::BIGINT AS cliente_id, 'Ana' AS nombre, 'a@example.test' AS email, 'Madrid' AS ciudad,
           '28001' AS codigo_postal, TIMESTAMPTZ '2026-01-01 10:00:00+00' AS creado_en,
           TIMESTAMPTZ '2026-11-01 08:00:00+00' AS actualizado_en""")
escribir("operativa", "productos", "2026-11-01", """
    SELECT * FROM (VALUES
        (7, 'TR-7', 'Martillo', 3, 1050::BIGINT, true, TIMESTAMPTZ '2026-01-01 10:00:00+00'),
        (8, 'TR-8', 'Clavos', 4, 500::BIGINT, true, TIMESTAMPTZ '2026-01-01 10:00:00+00')
    ) AS t (producto_id, sku, nombre, categoria_id, precio_centimos, activo, actualizado_en)""")
print(f"lago de juguete en {raiz}")
