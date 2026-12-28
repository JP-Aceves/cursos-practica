"""Escribe lake/silver/pedidos como tabla Delta: tres versiones sobre los volcados del origen."""
import shutil

import duckdb
from deltalake import DeltaTable, write_deltalake

RUTA = "lake/silver/pedidos"
SILVER = """
    SELECT pedido_id, cliente_id, tienda_id, canal, estado,
           timezone('Europe/Madrid', creado_en)::DATE AS fecha,
           creado_en, actualizado_en
    FROM read_parquet('lake/raw/origen/pedidos/fecha_carga={dia}/pedidos.parquet')
"""


def main() -> None:
    shutil.rmtree(RUTA, ignore_errors=True)
    con = duckdb.connect()
    base = con.sql(SILVER.format(dia="2026-10-31")).to_arrow_table()
    nuevo = con.sql(SILVER.format(dia="2026-11-04")).to_arrow_table()
    con.register("base", base)
    con.register("nuevo", nuevo)

    write_deltalake(RUTA, base, mode="overwrite")                       # versión 0
    nuevos = con.sql(
        "SELECT * FROM nuevo WHERE pedido_id NOT IN (SELECT pedido_id FROM base)"
    ).to_arrow_table()
    write_deltalake(RUTA, nuevos, mode="append")                        # versión 1

    cambiados = con.sql(
        "SELECT n.* FROM nuevo AS n JOIN base AS b USING (pedido_id) WHERE n.estado <> b.estado"
    ).to_arrow_table()
    (DeltaTable(RUTA).merge(cambiados, "t.pedido_id = s.pedido_id", source_alias="s", target_alias="t")
        .when_matched_update_all().execute())                           # versión 2
    con.close()

    dt = DeltaTable(RUTA)
    print("versión actual", dt.version(), "con", dt.to_pyarrow_table(engine="datafusion").num_rows, "filas")
    for h in sorted(dt.history(), key=lambda h: h["version"]):
        print(h["version"], h["operation"])
    for v in (0, 1, 2):
        filas = DeltaTable(RUTA, version=v).to_pyarrow_table(engine="datafusion").num_rows
        print("versión", v, filas, "filas")


if __name__ == "__main__":
    main()
