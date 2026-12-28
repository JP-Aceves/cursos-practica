"""El mismo cast con ANSI activo y apagado, y con try_cast."""
from comun import ESQUEMA, HISTORICO, sesion

spark = sesion("ansi")
spark.sparkContext.setLogLevel("OFF")  # las trazas de Java del ejecutor tapan el mensaje
lineas = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA)
lineas.createOrReplaceTempView("lineas")

print("ansi.enabled =", spark.conf.get("spark.sql.ansi.enabled"))
try:
    spark.sql("SELECT count(cast(cantidad AS int)) FROM lineas").show()
except Exception as error:
    print(type(error).__name__, error.getCondition())
    print(str(error).split("\n")[0][:230], "...")

spark.conf.set("spark.sql.ansi.enabled", "false")
print("\nansi.enabled =", spark.conf.get("spark.sql.ansi.enabled"))
spark.sql("SELECT count(*) AS filas, count(cast(cantidad AS int)) AS cantidades_validas FROM lineas").show()

spark.conf.set("spark.sql.ansi.enabled", "true")
print("ansi.enabled =", spark.conf.get("spark.sql.ansi.enabled"), "con try_cast")
spark.sql("SELECT count(*) AS filas, count(try_cast(cantidad AS int)) AS cantidades_validas FROM lineas").show()
