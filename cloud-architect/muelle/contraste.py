"""¿Decide nuestro programa igual que la nube de mentira? Arranca otra, con los permisos encendidos, y compara."""
import json
import logging
from urllib.request import Request, urlopen

import boto3
from botocore.exceptions import ClientError
from moto.server import ThreadedMotoServer

from politicas import AMPLIA, CUBO, TABLA, TRABAJADOR, decidir


def cliente(servicio, clave=None):
    c = clave or {"AccessKeyId": "x", "SecretAccessKey": "x"}
    return boto3.client(servicio, region_name="eu-south-2", endpoint_url="http://localhost:5055",
                        aws_access_key_id=c["AccessKeyId"], aws_secret_access_key=c["SecretAccessKey"])

def usuario(nombre, politica):
    iam = cliente("iam")
    iam.create_user(UserName=nombre)
    iam.put_user_policy(UserName=nombre, PolicyName="p", PolicyDocument=json.dumps({"Version": "2012-10-17"} | politica))
    return iam.create_access_key(UserName=nombre)["AccessKey"]

def intenta(llamada):
    """Solo cuenta si lo para un permiso. Otro error quiere decir que el permiso estaba bien."""
    try:
        llamada()
    except ClientError as e:
        return str(e.response["Error"]["Code"]) not in ("403", "AccessDeniedException", "AccessDenied", "UnauthorizedOperation")
    return True

def main():
    logging.getLogger("werkzeug").setLevel(logging.ERROR)
    nube = ThreadedMotoServer(port=5055, verbose=False)
    nube.start()
    s3, base = cliente("s3"), cliente("dynamodb")
    s3.create_bucket(Bucket="muelle-prod-billetes", CreateBucketConfiguration={"LocationConstraint": "eu-south-2"})
    base.create_table(TableName="muelle-prod-reservas", BillingMode="PAY_PER_REQUEST", KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}],
                      AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}])
    claves = {"trabajador": (TRABAJADOR, usuario("trabajador", TRABAJADOR)), "administradora": (AMPLIA, usuario("administradora", AMPLIA))}
    urlopen(Request("http://localhost:5055/moto-api/reset-auth", b"0", {"Content-Type": "text/plain"})).close()        # desde aquí, mira los permisos
    iguales = 0
    for nombre, (politica, clave) in claves.items():
        d, s = cliente("dynamodb", clave), cliente("s3", clave)
        casos = [("dynamodb:PutItem", TABLA, lambda d=d: d.put_item(TableName="muelle-prod-reservas", Item={"pk": {"S": "a"}})),
                 ("dynamodb:Scan", TABLA, lambda d=d: d.scan(TableName="muelle-prod-reservas")),
                 ("s3:PutObject", f"{CUBO}/billetes/1.pdf", lambda s=s: s.put_object(Bucket="muelle-prod-billetes", Key="billetes/1.pdf", Body=b"x")),
                 ("s3:PutObject", f"{CUBO}/facturas/1.pdf", lambda s=s: s.put_object(Bucket="muelle-prod-billetes", Key="facturas/1.pdf", Body=b"x"))]
        for accion, recurso, llamada in casos:
            nuestro, suyo = decidir(accion, recurso, politica)[0], intenta(llamada)
            iguales += nuestro == suyo
            print(f"{nombre:<16}{accion:<19}{recurso.split('/', 1)[1]:<22}nuestro: {'sí' if nuestro else 'no'}  nube: {'sí' if suyo else 'no'}")
    print(f"coinciden {iguales} de 8")
    nube.stop()

if __name__ == "__main__":
    main()
