"""La misma consulta con la API de DataFrame y con SQL: un solo plan físico."""
from pyspark.sql import functions as F

from comun import ESQUEMA, HISTORICO, sesion

spark = sesion("api-y-sql")
lineas = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA)
lineas.createOrReplaceTempView("lineas")

con_api = (
    lineas.filter(F.col("estado") == "entregado")
    .groupBy("canal")
    .agg(F.count("*").alias("lineas"))
)
con_sql = spark.sql(
    "SELECT canal, count(*) AS lineas FROM lineas WHERE estado = 'entregado' GROUP BY canal"
)
print("== API ==")
con_api.explain()
print("== SQL ==")
con_sql.explain()
con_api.orderBy("canal").show()
