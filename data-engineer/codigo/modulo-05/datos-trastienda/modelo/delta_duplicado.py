"""Un append repetido duplica filas; la prueba de grano lo detecta y la versión anterior lo arregla."""
import duckdb
from deltalake import DeltaTable, write_deltalake

RUTA = "lake/silver/pedidos"
PRUEBA = "SELECT pedido_id FROM tabla GROUP BY pedido_id HAVING count(*) > 1"


def duplicados(version: int | None = None) -> int:
    tabla = DeltaTable(RUTA, version=version).to_pyarrow_table(engine="datafusion")
    return len(duckdb.sql(PRUEBA).fetchall())  # noqa: F841 (duckdb ve la variable local «tabla»)


if __name__ == "__main__":
    actual = DeltaTable(RUTA).to_pyarrow_table(engine="datafusion")
    write_deltalake(RUTA, actual.slice(0, 10), mode="append")           # el error: diez pedidos otra vez
    print("versión", DeltaTable(RUTA).version(), "pedidos repetidos:", duplicados())
    DeltaTable(RUTA).restore(2)                                         # vuelve al estado de la versión 2
    print("versión", DeltaTable(RUTA).version(), "pedidos repetidos:", duplicados())
    for h in sorted(DeltaTable(RUTA).history(), key=lambda h: h["version"]):
        print(h["version"], h["operation"])
