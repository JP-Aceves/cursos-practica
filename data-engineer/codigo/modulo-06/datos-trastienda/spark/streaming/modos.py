"""Los mismos pedidos por ventana, escritos a la consola con el modo de salida que se pida."""
import argparse

from pedidos_kafka import leer, por_ventana
from pyspark.sql import SparkSession

cli = argparse.ArgumentParser()
cli.add_argument("--broker", default="kafka:19092")
cli.add_argument("--topic", default="pedidos")
cli.add_argument("--modo", choices=["append", "update", "complete"], default="update")
cli.add_argument("--watermark", default="1 minute")
cli.add_argument("--lote", type=int, default=800)
args = cli.parse_args()

spark = SparkSession.builder.appName("modos-de-salida").getOrCreate()
resultado = por_ventana(leer(spark, args.broker, args.topic, args.lote), "1 minute", args.watermark)

consulta = (
    resultado.drop("importe_centimos").writeStream.format("console").outputMode(args.modo)
    .option("truncate", False)
    .trigger(availableNow=True)
    .start()
)
consulta.awaitTermination()
