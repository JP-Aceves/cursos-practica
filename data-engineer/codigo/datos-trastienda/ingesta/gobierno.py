"""Qué puede hacer cada identidad del bucket: ingeniería administra y analistas solo lee gold.

Uso: python -m ingesta.gobierno        (con las variables de .env.example en el entorno)
"""
import os

import boto3
from botocore.exceptions import ClientError

BUCKET = "trastienda-lago"


def cliente(clave: str, secreto: str):
    return boto3.client(
        "s3",
        endpoint_url=os.environ.get("OBJETOS_ENDPOINT", "http://localhost:47370"),
        aws_access_key_id=os.environ[clave],
        aws_secret_access_key=os.environ[secreto],
        region_name="us-east-1",
    )


def primera_clave(s3, prefijo: str) -> str:
    return s3.list_objects_v2(Bucket=BUCKET, Prefix=prefijo, MaxKeys=1)["Contents"][0]["Key"]


def intentar(operacion) -> str:
    try:
        operacion()
        return "permitido"
    except ClientError as error:
        return error.response["Error"]["Code"]


if __name__ == "__main__":
    ingenieria = cliente("OBJETOS_ACCESS_KEY", "OBJETOS_SECRET_KEY")
    analistas = cliente("OBJETOS_ANALISTA_KEY", "OBJETOS_ANALISTA_SECRET")
    gold = primera_clave(ingenieria, "lake/gold/mart_ventas_diarias/")
    bronze = primera_clave(ingenieria, "lake/raw/operativa/clientes/")
    pruebas = {
        "listar gold": lambda s3: s3.list_objects_v2(Bucket=BUCKET, Prefix="lake/gold/", MaxKeys=1),
        "leer un objeto de gold": lambda s3: s3.get_object(Bucket=BUCKET, Key=gold)["Body"].read(),
        "listar bronze": lambda s3: s3.list_objects_v2(Bucket=BUCKET, Prefix="lake/raw/", MaxKeys=1),
        "leer un objeto de bronze": lambda s3: s3.get_object(Bucket=BUCKET, Key=bronze)["Body"].read(),
        "escribir en gold": lambda s3: s3.put_object(Bucket=BUCKET, Key="lake/gold/intruso.txt", Body=b"x"),
    }
    print(f"{'operación':26} {'ingeniería':>12} {'analistas':>12}")
    for nombre, prueba in pruebas.items():
        print(f"{nombre:26} {intentar(lambda: prueba(ingenieria)):>12} {intentar(lambda: prueba(analistas)):>12}")
    ingenieria.delete_object(Bucket=BUCKET, Key="lake/gold/intruso.txt")
