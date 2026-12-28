"""Cuántos bytes baja DuckDB del bucket para la misma pregunta, según cómo estén guardados los datos.

La pregunta: importe y unidades de todo el histórico, o solo de un mes. Una conexión nueva por consulta, sin caché.
"""
from ingesta.duckdb_s3 import conectar, leido

BUCKET = "s3://trastienda-lago"
PARTICIONADO = f"'{BUCKET}/lake/gold/fct_lineas_pedido/*/*/*.parquet'"
CSV = f"'{BUCKET}/comparacion/fct_lineas_pedido.csv'"
PARQUET = f"'{BUCKET}/comparacion/fct_lineas_pedido.parquet'"
DOS = "sum(importe_centimos), sum(cantidad)"


def preparar() -> None:
    """Escribe en `comparacion/` el mismo mart como un CSV y como un solo Parquet (fuera de `lake/`)."""
    con = conectar()
    todo = f"select * from {PARTICIONADO}"
    con.execute(f"COPY ({todo}) TO '{BUCKET}/comparacion/fct_lineas_pedido.csv' (FORMAT csv, HEADER)")
    con.execute(f"COPY ({todo}) TO '{BUCKET}/comparacion/fct_lineas_pedido.parquet' (FORMAT parquet, COMPRESSION zstd)")


CONSULTAS = {
    "CSV, dos columnas": f"select {DOS} from {CSV}",
    "Parquet, select *": f"select * from {PARQUET}",
    "Parquet, select * limit 10": f"select * from {PARQUET} limit 10",
    "Parquet, dos columnas": f"select {DOS} from {PARQUET}",
    "Particionado, select *": f"select * from {PARTICIONADO}",
    "Particionado, select * limit 10": f"select * from {PARTICIONADO} limit 10",
    "Particionado, dos columnas": f"select {DOS} from {PARTICIONADO}",
    "Particionado, solo octubre de 2026": f"select {DOS} from {PARTICIONADO} where anio = 2026 and mes = 10",
}

if __name__ == "__main__":
    preparar()
    print(f"{'consulta':36} {'bajado':>10} {'GET':>4} {'ficheros':>8}")
    for nombre, sql in CONSULTAS.items():
        r = leido(conectar(medir=True), sql)
        print(f"{nombre:36} {r['bajado']:>10} {r['get']:>4} {r['ficheros']:>8}")
