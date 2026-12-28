"""Pedidos por ventana de tiempo de evento, desde Kafka: cada ventana se escribe al cerrarla el watermark."""
import argparse

from pedidos_kafka import leer, por_ventana
from pyspark.sql import SparkSession

cli = argparse.ArgumentParser()
cli.add_argument("--broker", default="kafka:19092")
cli.add_argument("--topic", default="pedidos")
cli.add_argument("--ventana", default="1 minute")
cli.add_argument("--watermark", default="1 minute")
cli.add_argument("--lote", type=int, default=2000, help="offsets por micro-lote")
cli.add_argument("--salida", default="/lake/gold/ventas_por_minuto")
cli.add_argument("--checkpoint", default="/lake/checkpoints/ventas_por_minuto")
args = cli.parse_args()

spark = SparkSession.builder.appName("ventanas-pedidos").getOrCreate()
resultado = por_ventana(leer(spark, args.broker, args.topic, args.lote), args.ventana, args.watermark)

consulta = (
    resultado.writeStream.format("delta").outputMode("append")
    .option("checkpointLocation", args.checkpoint)
    .trigger(availableNow=True)
    .start(args.salida)
)
consulta.awaitTermination()

for lote in consulta.recentProgress:
    tardios = sum(o.get("numRowsDroppedByWatermark", 0) for o in lote["stateOperators"])
    marca = lote["eventTime"].get("watermark")
    print(f"lote {lote['batchId']}: {lote['numInputRows']} filas leídas, watermark {marca}, "
          f"descartadas por tardías {tardios}")
spark.read.format("delta").load(args.salida).orderBy("desde").show(truncate=False)
