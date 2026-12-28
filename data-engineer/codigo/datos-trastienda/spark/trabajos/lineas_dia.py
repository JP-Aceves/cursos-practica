"""Carga un día exportado en lake/silver/lineas con MERGE: inserta lo nuevo y actualiza el estado de lo que cambió."""
import sys

from pyspark.sql import Window, functions as F

from comun import sesion

DELTA = "/lake/silver/lineas"
EUROS = r"^[0-9]+\.[0-9]{2}$"
dia = sys.argv[1]

spark = sesion(f"lineas-dia-{dia}")

pedidos = spark.read.csv(
    f"/export/{dia}/pedidos.csv", header=True, mode="FAILFAST",
    schema="pedido_id long, cliente_id long, tienda_id int, canal string, estado string, creado_en string, actualizado_en string",
)
crudas = spark.read.csv(
    f"/export/{dia}/lineas_pedido.csv", header=True, mode="FAILFAST",
    schema="pedido_id long, linea int, producto_id int, cantidad string, precio_unitario string, descuento string",
)

con_motivo = crudas.withColumn(
    "motivo",
    F.when(~F.col("cantidad").rlike("^[0-9]+$"), "cantidad no entera")
    .when(F.col("precio_unitario").startswith("-"), "precio negativo")
    .when(~F.col("precio_unitario").rlike(EUROS), "precio sin formato euros.centimos")
    .when(~F.col("descuento").rlike(EUROS), "descuento sin formato euros.centimos"),
)
validas = con_motivo.filter("motivo is null").dropDuplicates(["pedido_id", "linea"])
rechazadas = con_motivo.filter("motivo is not null").dropDuplicates(["pedido_id", "linea"]).count()

# El pedido cambia de estado varias veces: se queda la última versión de cada pedido.
por_pedido = Window.partitionBy("pedido_id").orderBy(F.desc("actualizado_en"))
ultimo = pedidos.withColumn("n", F.row_number().over(por_pedido)).filter("n = 1").drop("n")

categorias = spark.read.format("delta").load(DELTA).select("producto_id", "categoria_id").dropna().distinct()
nuevas = (
    validas.join(ultimo, "pedido_id")
    .join(categorias, "producto_id", "left")
    .select(
        "pedido_id", "linea",
        F.to_utc_timestamp(F.to_timestamp("creado_en"), "Europe/Madrid").alias("creado_en"),
        "canal", "tienda_id", "cliente_id", "estado", "producto_id", "categoria_id",
        F.col("cantidad").cast("int").alias("cantidad"),
        F.round(F.col("precio_unitario").cast("decimal(12,2)") * 100).cast("long").alias("precio_unitario_centimos"),
        F.round(F.col("descuento").cast("decimal(12,2)") * 100).cast("long").alias("descuento_centimos"),
    )
)
nuevas.createOrReplaceTempView("nuevas")

print(f"{dia}: {crudas.count()} líneas leídas, {nuevas.count()} válidas y únicas, {rechazadas} rechazadas")
spark.sql(f"""
    MERGE INTO delta.`{DELTA}` AS destino
    USING nuevas AS origen
    ON destino.pedido_id = origen.pedido_id AND destino.linea = origen.linea
    WHEN MATCHED AND destino.estado <> origen.estado THEN UPDATE SET destino.estado = origen.estado
    WHEN NOT MATCHED THEN INSERT *
""").show()
print("filas en la tabla:", spark.read.format("delta").load(DELTA).count())
