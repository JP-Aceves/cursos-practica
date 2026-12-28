"""DuckDB conectado al bucket: una conexión con el secreto de S3 y una función que dice cuántos bytes bajaron."""
import os
import re

import duckdb


def conectar(analista: bool = False, medir: bool = False) -> duckdb.DuckDBPyConnection:
    """`medir` apaga la caché de ficheros de DuckDB: sin ella, la segunda consulta no baja nada y la cuenta engaña."""
    clave, secreto = ("OBJETOS_ANALISTA_KEY", "OBJETOS_ANALISTA_SECRET") if analista else (
        "OBJETOS_ACCESS_KEY", "OBJETOS_SECRET_KEY")
    endpoint = os.environ.get("OBJETOS_ENDPOINT", "http://localhost:47370").removeprefix("http://")
    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs")
    con.execute(
        "CREATE SECRET lago (TYPE s3, KEY_ID ?, SECRET ?, ENDPOINT ?, URL_STYLE 'path', USE_SSL false,"
        " REGION 'us-east-1')",
        [os.environ[clave], os.environ[secreto], endpoint],
    )
    if medir:
        con.execute("SET enable_external_file_cache = false")
    return con


def leido(con: duckdb.DuckDBPyConnection, sql: str) -> dict[str, str]:
    """Ejecuta la consulta con EXPLAIN ANALYZE y saca lo que bajó de S3: bytes (`in:`), peticiones GET y ficheros."""
    plan = con.execute("EXPLAIN ANALYZE " + sql).fetchall()[0][1]

    def sacar(patron: str) -> str:
        return (re.search(patron, plan) or [None, "-"])[1]

    return {
        "bajado": sacar(r"in:\s+([\d.,]+ \w+)"),
        "get": sacar(r"#GET:\s+(\d+)"),
        "ficheros": sacar(r"Total Files Read:\s+(\d+)"),
    }


if __name__ == "__main__":
    import sys
    from pathlib import Path

    con = conectar(analista="--analista" in sys.argv)
    lineas = Path(sys.argv[1]).read_text().splitlines()
    texto = "\n".join(linea for linea in lineas if not linea.lstrip().startswith("--"))
    for sentencia in os.path.expandvars(texto).split(";"):  # ${VARIABLE} se sustituye por el entorno
        if sentencia.strip():
            print(con.sql(sentencia))
