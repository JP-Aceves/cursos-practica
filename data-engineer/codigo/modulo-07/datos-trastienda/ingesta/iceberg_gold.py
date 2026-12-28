"""`gold.ventas_diarias` como tabla Iceberg en el bucket: PyIceberg la escribe y el catálogo SQL recuerda dónde está.

Uso: python -m ingesta.iceberg_gold        (con las variables de .env.example en el entorno)
Cada ejecución sustituye el contenido por el del mart: dos ejecuciones dejan las mismas filas y un snapshot más.
"""
import os
from pathlib import Path

import duckdb
from pyiceberg.catalog.sql import SqlCatalog
from pyiceberg.transforms import MonthTransform

BUCKET = "trastienda-lago"
CATALOGO_DB = Path("iceberg_catalogo.db")


def catalogo() -> SqlCatalog:
    return SqlCatalog(
        "trastienda",
        uri=f"sqlite:///{CATALOGO_DB.resolve()}",
        warehouse=f"s3://{BUCKET}/warehouse",
        **{
            "s3.endpoint": os.environ.get("OBJETOS_ENDPOINT", "http://localhost:47370"),
            "s3.access-key-id": os.environ["OBJETOS_ACCESS_KEY"],
            "s3.secret-access-key": os.environ["OBJETOS_SECRET_KEY"],
            "s3.region": "us-east-1",
        },
    )


def main() -> None:
    mart = duckdb.connect("almacen.duckdb", read_only=True).sql(
        "SELECT fecha, tienda_id, tienda, pedidos, unidades, importe_centimos FROM mart_ventas_diarias"
    ).to_arrow_table()
    cat = catalogo()
    cat.create_namespace_if_not_exists("gold")
    if not cat.table_exists("gold.ventas_diarias"):
        nueva = cat.create_table("gold.ventas_diarias", schema=mart.schema)
        with nueva.update_spec() as spec:
            spec.add_field("fecha", MonthTransform(), "fecha_mes")
    cat.load_table("gold.ventas_diarias").overwrite(mart)
    tabla = cat.load_table("gold.ventas_diarias")
    print("filas:", tabla.scan().to_arrow().num_rows)
    print("snapshots:", len(tabla.snapshots()))
    print("metadatos vigentes:", tabla.metadata_location)


if __name__ == "__main__":
    main()
