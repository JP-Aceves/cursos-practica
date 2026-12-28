"""AQE cambia un sort-merge join por un broadcast cuando ve que un lado resulta pequeño."""
import contextlib
import io

from comun import SILVER_HISTORICO, sesion

spark = sesion("aqe-join")
lineas = spark.read.parquet(SILVER_HISTORICO)
# Spark no sabe de antemano que este filtro deja poco: estima con el tamaño de todo el silver.
caras = lineas.filter("precio_unitario_centimos > 30000").withColumnRenamed("linea", "linea_cara")
con_caras = lineas.join(caras.select("pedido_id", "linea_cara", "descuento_centimos"), "pedido_id")


def nodos(df) -> None:
    salida = io.StringIO()
    with contextlib.redirect_stdout(salida):
        df.explain()
    for linea in salida.getvalue().splitlines():
        if any(n in linea for n in ("Plan ==", "Join", "Exchange", "isFinalPlan")):
            print(linea.rstrip()[:100])


print("antes de ejecutar:")
nodos(con_caras)
print("filas:", len(con_caras.collect()))
print("después de ejecutar:")
nodos(con_caras)
