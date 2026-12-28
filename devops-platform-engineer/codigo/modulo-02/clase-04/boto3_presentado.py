"""Boto3 solo se presenta: no se ejecuta, porque pide una cuenta de AWS y credenciales (módulo 07)."""

import boto3

cliente = boto3.client("s3", region_name="eu-west-1")
paginador = cliente.get_paginator("list_objects_v2")
for pagina in paginador.paginate(Bucket="amzn-s3-demo-bucket"):
    print(pagina["Contents"])
