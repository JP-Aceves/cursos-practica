"""Pide credenciales que caducan y mira qué son."""
import json
from datetime import UTC, datetime

import boto3

CONFIANZA = {"Version": "2012-10-17", "Statement": [
    {"Effect": "Allow", "Action": "sts:AssumeRole", "Principal": {"AWS": "arn:aws:iam::123456789012:root"},
     "Condition": {"StringEquals": {"sts:ExternalId": "muelle-7f3a"}}}]}

def crear(nombre="lector-de-informes"):
    """Un rol tiene dos papeles: quién puede ponérselo y qué puede hacer con él puesto."""
    iam = boto3.client("iam")
    try:
        iam.create_role(RoleName=nombre, AssumeRolePolicyDocument=json.dumps(CONFIANZA), MaxSessionDuration=3600)
    except iam.exceptions.EntityAlreadyExistsException:
        pass
    iam.put_role_policy(RoleName=nombre, PolicyName="leer", PolicyDocument=json.dumps({"Version": "2012-10-17", "Statement": [
        {"Effect": "Allow", "Action": ["s3:GetObject", "s3:ListBucket"], "Resource": "*"}]}))
    return f"arn:aws:iam::123456789012:role/{nombre}"

def ponerse(rol, quien, segundos=900):
    """El nombre de la sesión sale en la auditoría: que diga quién fue."""
    return boto3.client("sts").assume_role(RoleArn=rol, RoleSessionName=quien, DurationSeconds=segundos, ExternalId="muelle-7f3a")

def main():
    antes = boto3.client("sts").get_caller_identity()["Arn"]
    r = ponerse(crear(), "elisa")
    c = r["Credentials"]
    quedan = (c["Expiration"] - datetime.now(UTC)).total_seconds() / 60
    puesto = boto3.client("sts", aws_access_key_id=c["AccessKeyId"], aws_secret_access_key=c["SecretAccessKey"],
                          aws_session_token=c["SessionToken"])
    print("antes  ", antes)
    print("después", puesto.get_caller_identity()["Arn"])
    print(f"la clave empieza por {c['AccessKeyId'][:4]} y caduca en {quedan:.0f} minutos")

if __name__ == "__main__":
    main()
