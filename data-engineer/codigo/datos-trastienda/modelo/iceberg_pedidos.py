"""Los mismos pedidos en una tabla Iceberg local: catálogo SQLite y dos commits."""
import shutil
from pathlib import Path

import duckdb
from pyiceberg.catalog.sql import SqlCatalog

SILVER = """
    SELECT pedido_id, cliente_id, tienda_id, canal, estado,
           timezone('Europe/Madrid', creado_en)::DATE AS fecha
    FROM read_parquet('lake/raw/origen/pedidos/fecha_carga={dia}/pedidos.parquet')
"""


def main() -> None:
    raiz = Path("lake/iceberg").resolve()
    shutil.rmtree(raiz, ignore_errors=True)
    raiz.mkdir(parents=True)
    catalogo = SqlCatalog("local", uri=f"sqlite:///{raiz}/catalogo.db", warehouse=f"file://{raiz}")
    catalogo.create_namespace("silver")

    base = duckdb.sql(SILVER.format(dia="2026-10-31")).to_arrow_table()
    nuevo = duckdb.sql(SILVER.format(dia="2026-11-04")).to_arrow_table()
    nuevos = duckdb.sql(
        "SELECT * FROM nuevo WHERE pedido_id NOT IN (SELECT pedido_id FROM base)"
    ).to_arrow_table()

    tabla = catalogo.create_table("silver.pedidos", schema=base.schema)
    tabla.append(base)
    tabla.append(nuevos)

    print("snapshots:", len(tabla.snapshots()))
    for s in tabla.snapshots():
        print(s.snapshot_id, s.summary.operation.value, s.summary["total-records"])
    primero = tabla.snapshots()[0].snapshot_id
    print("lectura del primero:", tabla.scan(snapshot_id=primero).to_arrow().num_rows, "filas")
    print("lectura actual:", tabla.scan().to_arrow().num_rows, "filas")


if __name__ == "__main__":
    main()
