"""Bajar del almacén las fotos hasta la fecha. Un contenedor empieza siempre vacío."""

import os

import boto3

from compas import config

CUBO = os.environ.get("COMPAS_CUBO", "compas-datos")


def main() -> None:
    s3 = boto3.client("s3", endpoint_url=os.environ.get("COMPAS_S3"))
    hoy = config.leer()["datos"]["hoy"]
    destino = config.crudo()
    destino.mkdir(parents=True, exist_ok=True)
    paginas = s3.get_paginator("list_objects_v2").paginate(Bucket=CUBO, Prefix="crudo/")
    n = 0
    for objeto in (o for pagina in paginas for o in pagina.get("Contents", [])):
        nombre = objeto["Key"].removeprefix("crudo/")
        if nombre == "bajas.parquet" or nombre <= f"socios-{hoy}.parquet":
            s3.download_file(CUBO, objeto["Key"], destino / nombre)
            n += 1
    print(f"{n} ficheros hasta el {hoy}")


if __name__ == "__main__":
    main()
