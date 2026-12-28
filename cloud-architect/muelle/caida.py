"""Romper a propósito: borrar, recuperar y contar qué se ha perdido."""
import math
import time
import uuid

import boto3


def por_zona(necesarias, zonas, caen=1):
    """Copias en cada zona para que, cuando caigan `caen`, queden las que hacen falta."""
    return math.ceil(necesarias / (zonas - caen))

def fichero_borrado(cubo="muelle-prod-billetes"):
    """Con versiones, borrar solo pone una tapa. Quitarla devuelve el fichero."""
    s3 = boto3.client("s3")
    s3.put_object(Bucket=cubo, Key="billetes/1.pdf", Body=b"billete bueno")
    s3.delete_object(Bucket=cubo, Key="billetes/1.pdf")
    antes = s3.list_objects_v2(Bucket=cubo, Prefix="billetes/1.pdf")["KeyCount"]
    tapa = next(d for d in s3.list_object_versions(Bucket=cubo, Prefix="billetes/1.pdf")["DeleteMarkers"] if d["IsLatest"])
    s3.delete_object(Bucket=cubo, Key="billetes/1.pdf", VersionId=tapa["VersionId"])
    return antes, s3.get_object(Bucket=cubo, Key="billetes/1.pdf")["Body"].read().decode()

def tabla_rota(filas=500, tarde=60):
    """Copia, sigue vendiendo, borra todo y recupera. Lo vendido tras la copia no vuelve."""
    base, nombre = boto3.client("dynamodb"), f"ensayo-{uuid.uuid4().hex[:6]}"
    base.create_table(TableName=nombre, BillingMode="PAY_PER_REQUEST", KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}],
                      AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}])
    meter = lambda a, b: [base.put_item(TableName=nombre, Item={"pk": {"S": f"R{i}"}}) for i in range(a, b)]
    meter(0, filas)
    copia = base.create_backup(TableName=nombre, BackupName="diaria")["BackupDetails"]["BackupArn"]
    meter(filas, filas + tarde)
    base.delete_table(TableName=nombre)
    empieza = time.perf_counter()
    base.restore_table_from_backup(TargetTableName=nombre + "-vuelta", BackupArn=copia)
    vuelven = base.scan(TableName=nombre + "-vuelta", Select="COUNT")["Count"]
    return filas + tarde, vuelven, time.perf_counter() - empieza

def main():
    print("para 8 copias en marcha pase lo que pase:")
    for z in (2, 3):
        n = por_zona(8, z)
        print(f"  {z} zonas: {n} por zona, {n * z} pagadas, {n * z / 8 - 1:.0%} de más")
    print("ficheros tras borrar: %d; al quitar la tapa: %s" % fichero_borrado())
    habia, hay, _ = tabla_rota()
    print(f"tabla: había {habia}, vuelven {hay}, se pierden {habia - hay}")

if __name__ == "__main__":
    main()
