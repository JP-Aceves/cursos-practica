"""Subir las fotos al almacén. Crea los cubos si faltan."""

import os

import boto3
from botocore.exceptions import ClientError

from compas import config
from compas.traer import CUBO


def main() -> None:
    s3 = boto3.client("s3", endpoint_url=os.environ.get("COMPAS_S3"))
    for cubo in (CUBO, "compas-modelos"):
        try:
            s3.head_bucket(Bucket=cubo)
        except ClientError:
            s3.create_bucket(Bucket=cubo)
    ficheros = sorted(config.crudo().glob("*.parquet"))
    for f in ficheros:
        s3.upload_file(f, CUBO, f"crudo/{f.name}")
    print(f"{len(ficheros)} ficheros en {CUBO}")


if __name__ == "__main__":
    main()
