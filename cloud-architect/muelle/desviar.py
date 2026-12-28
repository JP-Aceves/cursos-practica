"""Alguien toca la consola un viernes: quita las versiones del cubo a mano."""
import boto3

boto3.client("s3").put_bucket_versioning(Bucket="muelle-billetes-pruebas", VersioningConfiguration={"Status": "Suspended"})
print("versiones suspendidas, y Terraform no lo sabe")
