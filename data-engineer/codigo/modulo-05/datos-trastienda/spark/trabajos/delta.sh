#!/bin/sh
# Lanza un trabajo con Delta: el primer argumento es el trabajo y el resto, sus argumentos.
trabajo=$1
shift
exec /opt/spark/bin/spark-submit --master 'local[2]' \
  --packages io.delta:delta-spark_2.13:4.4.1 \
  --conf spark.sql.extensions=io.delta.sql.DeltaSparkSessionExtension \
  --conf spark.sql.catalog.spark_catalog=org.apache.spark.sql.delta.catalog.DeltaCatalog \
  "/trabajos/$trabajo" "$@"
