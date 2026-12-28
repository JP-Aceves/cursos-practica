"""El lago en un bucket: sube `lake/` a S3 (SeaweedFS en local) y lista lo que hay.

Uso: python -m ingesta.objetos subir lake trastienda-lago
Las claves salen del entorno (OBJETOS_ACCESS_KEY y OBJETOS_SECRET_KEY, como en .env.example), nunca del código.
"""
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ENDPOINT = os.environ.get("OBJETOS_ENDPOINT", "http://localhost:47370")


def cliente():
    import boto3

    return boto3.client(
        "s3",
        endpoint_url=ENDPOINT,
        aws_access_key_id=os.environ["OBJETOS_ACCESS_KEY"],
        aws_secret_access_key=os.environ["OBJETOS_SECRET_KEY"],
        region_name="us-east-1",
    )


def claves_locales(carpeta: Path) -> dict[str, Path]:
    """Cada fichero con la clave que tendrá en el bucket: la ruta relativa a la carpeta, con `/`."""
    raiz = carpeta.parent
    return {str(f.relative_to(raiz)).replace(os.sep, "/"): f for f in sorted(carpeta.rglob("*")) if f.is_file()}


def remotas(s3, bucket: str, prefijo: str) -> dict[str, int]:
    """Clave y tamaño de lo que ya hay bajo un prefijo."""
    hay = {}
    for pagina in s3.get_paginator("list_objects_v2").paginate(Bucket=bucket, Prefix=prefijo):
        for objeto in pagina.get("Contents", []):
            hay[objeto["Key"]] = objeto["Size"]
    return hay


def pendientes(locales: dict[str, Path], remoto: dict[str, int]) -> list[str]:
    """Lo que falta o tiene otro tamaño. Subir dos veces lo mismo no cambia nada: la carga es idempotente."""
    return [k for k, f in locales.items() if remoto.get(k) != f.stat().st_size]


def subir(carpeta: Path, bucket: str, hilos: int = 8) -> dict[str, int]:
    s3 = cliente()
    if bucket not in {b["Name"] for b in s3.list_buckets()["Buckets"]}:
        s3.create_bucket(Bucket=bucket)
    locales = claves_locales(carpeta)
    falta = pendientes(locales, remotas(s3, bucket, carpeta.name + "/"))
    with ThreadPoolExecutor(hilos) as pool:
        list(pool.map(lambda k: s3.upload_file(str(locales[k]), bucket, k), falta))
    return {"locales": len(locales), "subidos": len(falta), "bytes": sum(locales[k].stat().st_size for k in falta)}


if __name__ == "__main__":
    if sys.argv[1] != "subir":
        raise SystemExit("uso: python -m ingesta.objetos subir <carpeta> <bucket>")
    print(subir(Path(sys.argv[2]), sys.argv[3]))
