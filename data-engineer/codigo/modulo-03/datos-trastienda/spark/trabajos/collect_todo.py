"""collect() de todo el histórico al driver, con una memoria de driver pequeña."""
from comun import ESQUEMA, HISTORICO, sesion

spark = sesion("collect-todo")
spark.sparkContext.setLogLevel("OFF")
lineas = spark.read.csv(HISTORICO, header=True, schema=ESQUEMA)
try:
    filas = lineas.collect()
    print("traídas al driver:", len(filas))
except Exception as error:
    print(type(error).__name__)
    print(str(error)[:260])
