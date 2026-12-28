"""Lee el histórico dos veces: con el esquema inferido y con el declarado."""
import time

from comun import ESQUEMA, HISTORICO, sesion

spark = sesion("esquema")

t0 = time.perf_counter()
inferido = spark.read.csv(HISTORICO, header=True, inferSchema=True)
print(f"inferida: {time.perf_counter() - t0:.1f} s antes de pedir nada")
inferido.printSchema()
print("filas:", inferido.count(), f"({time.perf_counter() - t0:.1f} s en total)")

t0 = time.perf_counter()
declarado = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA)
print(f"\ndeclarada: {time.perf_counter() - t0:.1f} s")
print("filas:", declarado.count(), f"({time.perf_counter() - t0:.1f} s en total)")
