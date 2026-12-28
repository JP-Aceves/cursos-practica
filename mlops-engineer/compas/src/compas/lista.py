"""La lista de Olga: las 200 personas a las que llamar esta semana."""

import json
import os

import mlflow
import pandas as pd
from prometheus_client import CollectorRegistry, Gauge, push_to_gateway

from compas import config, esquema
from compas.datos import RASGOS
from compas.modelo import LLAMADAS
from compas.registro import NOMBRE


def main() -> None:
    hoy = config.leer()["datos"]["hoy"]
    foto = pd.read_parquet(config.crudo() / f"socios-{hoy}.parquet")
    esquema.SOCIOS.validate(foto)
    m = mlflow.pyfunc.load_model(f"models:/{NOMBRE}@produccion")
    foto["nota"] = m.predict(foto[RASGOS])[:, 1].round(4)
    lista = foto.nlargest(LLAMADAS, "nota")[["socio", "centro", "nota"]]
    config.salida().mkdir(parents=True, exist_ok=True)
    destino = config.salida() / f"lista-{hoy}.csv"
    borrador = destino.with_suffix(".tmp")
    lista.to_csv(borrador, index=False)
    borrador.replace(destino)  # o está entera o no está
    if puerta := os.environ.get("COMPAS_PUSH"):
        r = CollectorRegistry()
        g = Gauge("compas_lista_hecha_timestamp", "Cuándo salió la lista", registry=r)
        g.set_to_current_time()
        push_to_gateway(puerta, job="lista", registry=r)
    print(json.dumps({"lista": str(destino), "personas": len(lista)}))


if __name__ == "__main__":
    main()
