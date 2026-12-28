#!/bin/sh
# Lanza un trabajo de streaming con el conector de Kafka y Delta: el primer argumento es el trabajo y el resto, sus argumentos.
trabajo=$1
shift
exec /opt/spark/bin/spark-submit --master 'local[2]' \
  --packages org.apache.spark:spark-sql-kafka-0-10_2.13:4.2.1,io.delta:delta-spark_2.13:4.4.1 \
  --conf spark.sql.extensions=io.delta.sql.DeltaSparkSessionExtension \
  --conf spark.sql.catalog.spark_catalog=org.apache.spark.sql.delta.catalog.DeltaCatalog \
  --conf spark.sql.session.timeZone=UTC \
  --conf spark.sql.shuffle.partitions=4 \
  "/streaming/$trabajo" "$@"
