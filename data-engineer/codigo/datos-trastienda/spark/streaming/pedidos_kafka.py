"""Lo que comparten los trabajos de streaming: leer `pedidos` de Kafka y contarlos por ventana de tiempo de evento."""
from pyspark.sql import DataFrame, SparkSession
from pyspark.sql import functions as F

ESQUEMA = (
    "evento_id string, tipo string, pedido_id long, cliente_id long, "
    "importe_centimos long, ocurrido_en string, enviado_en string"
)


def leer(spark: SparkSession, broker: str, topic: str, lote: int) -> DataFrame:
    """Los `pedido_creado` del topic, con `ocurrido_en` como timestamp; `lote` limita los offsets de cada micro-lote."""
    return (
        spark.readStream.format("kafka")
        .option("kafka.bootstrap.servers", broker)
        .option("subscribe", topic)
        .option("startingOffsets", "earliest")
        .option("maxOffsetsPerTrigger", lote)
        .load()
        .select(F.from_json(F.col("value").cast("string"), ESQUEMA).alias("e"))
        .select("e.*")
        .withColumn("ocurrido_en", F.to_timestamp("ocurrido_en"))
        .where(F.col("tipo") == "pedido_creado")
    )


def por_ventana(pedidos: DataFrame, ventana: str, watermark: str) -> DataFrame:
    """Quita repetidos y cuenta pedidos e importe por ventana; el watermark decide cuándo se cierra cada una."""
    return (
        pedidos.withWatermark("ocurrido_en", watermark)
        .dropDuplicatesWithinWatermark(["evento_id"])
        .groupBy(F.window("ocurrido_en", ventana).alias("ventana"))
        .agg(F.count("*").alias("pedidos"), F.sum("importe_centimos").alias("importe_centimos"))
        .select(F.col("ventana.start").alias("desde"), F.col("ventana.end").alias("hasta"),
                "pedidos", "importe_centimos")
    )
