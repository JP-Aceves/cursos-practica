"""Los mismos pedidos contados por minuto según cuándo ocurrieron y según cuándo llegaron a Kafka."""
import argparse

from pyspark.sql import SparkSession
from pyspark.sql import functions as F

ESQUEMA = "evento_id string, tipo string, ocurrido_en string"

cli = argparse.ArgumentParser()
cli.add_argument("--broker", default="kafka:19092")
cli.add_argument("--topic", default="pedidos")
args = cli.parse_args()

spark = SparkSession.builder.appName("dos-relojes").getOrCreate()
eventos = (
    spark.read.format("kafka")
    .option("kafka.bootstrap.servers", args.broker)
    .option("subscribe", args.topic)
    .load()
    .select(F.from_json(F.col("value").cast("string"), ESQUEMA).alias("e"), F.col("timestamp").alias("llegada"))
    .select("e.*", "llegada")
    .where(F.col("tipo") == "pedido_creado")
    .withColumn("ocurrido_en", F.to_timestamp("ocurrido_en"))
)
por_ocurrido = eventos.groupBy(F.window("ocurrido_en", "1 minute").alias("w")).count().select(
    F.col("w.start").alias("minuto"), F.col("count").alias("por_ocurrido"))
por_llegada = eventos.groupBy(F.window("llegada", "1 minute").alias("w")).count().select(
    F.col("w.start").alias("minuto"), F.col("count").alias("por_llegada"))
por_ocurrido.join(por_llegada, "minuto", "full").orderBy("minuto").show(truncate=False)
