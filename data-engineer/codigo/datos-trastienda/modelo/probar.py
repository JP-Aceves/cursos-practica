"""Ejecuta un fichero de pruebas (de serie, sql/modelo/pruebas.sql): cada una debe devolver cero filas."""
import re
import sys

import duckdb


def probar(con: duckdb.DuckDBPyConnection, fichero: str = "sql/modelo/pruebas.sql") -> int:
    texto = open(fichero).read()
    fallos = 0
    for nombre, consulta in re.findall(r"-- prueba: (.+?)\n(.+?;)\n", texto, flags=re.S):
        filas = con.execute(consulta).fetchall()
        print(f"{'FALLA' if filas else 'ok   '} {nombre}: {len(filas)} filas")
        fallos += bool(filas)
    return fallos


if __name__ == "__main__":
    fichero = sys.argv[1] if len(sys.argv) > 1 else "sql/modelo/pruebas.sql"
    sys.exit(1 if probar(duckdb.connect("almacen.duckdb", read_only=True), fichero) else 0)
