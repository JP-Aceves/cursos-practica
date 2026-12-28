"""Dos lotes de Parquet con columnas distintas, leídos sin y con mergeSchema."""
import shutil

from comun import sesion

spark = sesion("mergeschema")
RUTA = "/lake/prueba/pedidos_por_lote"
shutil.rmtree("/lake/prueba", ignore_errors=True)

# Hasta el 3 de noviembre: canal. Desde el 4: canal_venta y cupon.
antes = spark.createDataFrame([(1, "web", "pagado"), (2, "app", "enviado")], "pedido_id long, canal string, estado string")
despues = spark.createDataFrame(
    [(3, "web", "pagado", "OTONO10")], "pedido_id long, canal_venta string, estado string, cupon string"
)
antes.write.parquet(f"{RUTA}/lote=2026-11-03")
despues.write.parquet(f"{RUTA}/lote=2026-11-04")

print("sin mergeSchema:")
spark.read.parquet(RUTA).printSchema()
print("con mergeSchema:")
fusionado = spark.read.option("mergeSchema", "true").parquet(RUTA)
fusionado.printSchema()
fusionado.orderBy("pedido_id").show()
