"""Un stream de ficheros: cada pedidos.csv exportado entra una sola vez en una tabla Delta."""
from pyspark.sql import functions as F

from comun import sesion

DESTINO = "/lake/silver/pedidos_dia"
CHECKPOINT = "/lake/checkpoints/pedidos_dia"

spark = sesion("stream-pedidos")

entrada = spark.readStream.csv(
    "/export/*/pedidos.csv", header=True,
    schema="pedido_id long, cliente_id long, tienda_id int, canal string, estado string, creado_en string, actualizado_en string",
)
limpio = entrada.select(
    "pedido_id", "cliente_id", "tienda_id", "canal", "estado",
    F.to_utc_timestamp(F.to_timestamp("creado_en"), "Europe/Madrid").alias("creado_en"),
    F.to_utc_timestamp(F.to_timestamp("actualizado_en"), "Europe/Madrid").alias("actualizado_en"),
    F.input_file_name().alias("fichero"),
)

consulta = (
    limpio.writeStream.format("delta").outputMode("append")
    .option("checkpointLocation", CHECKPOINT)
    .trigger(availableNow=True)
    .start(DESTINO)
)
consulta.awaitTermination()

for lote in consulta.recentProgress:
    print(f"lote {lote['batchId']}: {lote['numInputRows']} filas de entrada")
tabla = spark.read.format("delta").load(DESTINO)
print("filas en la tabla:", tabla.count())
tabla.groupBy("fichero").count().orderBy("fichero").show(truncate=False)
