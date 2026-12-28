"""La última plaza: ochenta personas a la vez y veinte asientos."""
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

TABLA = "muelle-prod-reservas"
base = boto3.client("dynamodb", config=Config(max_pool_connections=40))

def texto(**campos):
    return {k: {"N": str(v)} if isinstance(v, int) else {"S": v} for k, v in campos.items()}

def abrir(salida, plazas):
    base.put_item(TableName=TABLA, Item=texto(pk=f"SALIDA#{salida}", sk="PLAZAS", libres=plazas))

def libres(salida):
    r = base.get_item(TableName=TABLA, Key=texto(pk=f"SALIDA#{salida}", sk="PLAZAS"), ConsistentRead=True)
    return int(r["Item"]["libres"]["N"])

def mirar_y_restar(salida, cliente):
    """Mal: entre mirar y escribir se cuela otro."""
    quedan = libres(salida)
    if quedan <= 0:
        return "llena"
    base.put_item(TableName=TABLA, Item=texto(pk=f"SALIDA#{salida}", sk="PLAZAS", libres=quedan - 1))
    base.put_item(TableName=TABLA, Item=texto(pk=f"SALIDA#{salida}", sk=f"RESERVA#{cliente}", cliente=cliente))
    return "vendida"

def de_una_vez(salida, cliente):
    """Bien: resta y apunta en una sola operación, y solo si queda sitio y no la tenía ya."""
    try:
        base.transact_write_items(TransactItems=[
            {"Update": {"TableName": TABLA, "Key": texto(pk=f"SALIDA#{salida}", sk="PLAZAS"),
                        "UpdateExpression": "SET libres = libres - :una", "ConditionExpression": "libres >= :una",
                        "ExpressionAttributeValues": {":una": {"N": "1"}}}},
            {"Put": {"TableName": TABLA, "Item": texto(pk=f"SALIDA#{salida}", sk=f"RESERVA#{cliente}", cliente=cliente),
                     "ConditionExpression": "attribute_not_exists(pk)"}}])
        return "vendida"
    except ClientError as e:
        motivos = [m["Code"] for m in e.response.get("CancellationReasons", [])]
        return "ya la tenía" if motivos[1:] == ["ConditionalCheckFailed"] else "llena"

def reservas(salida):
    """Una consulta, una partición: todas las reservas de un barco."""
    r = base.query(TableName=TABLA, KeyConditionExpression="pk = :p AND begins_with(sk, :r)",
                   ExpressionAttributeValues={":p": {"S": f"SALIDA#{salida}"}, ":r": {"S": "RESERVA#"}})
    return r["Count"]

def main():
    for nombre, vender in (("mirar y restar", mirar_y_restar), ("de una vez", de_una_vez)):
        salida = f"2027-08-01-0900-{nombre.split()[0]}-{sys.argv[1] if len(sys.argv) > 1 else 'a'}"
        abrir(salida, 20)
        with ThreadPoolExecutor(40) as grupo:
            dichas = Counter(grupo.map(lambda n, v=vender, s=salida: v(s, f"c{n:03}"), range(80)))
        print(f"{nombre:<16}{dict(dichas)}  reservas guardadas: {reservas(salida)}  libres: {libres(salida)}")
    print("la misma persona otra vez, con sitio:", end=" ")
    abrir("2027-08-02-0900", 5)
    print(de_una_vez("2027-08-02-0900", "c001"), "/", de_una_vez("2027-08-02-0900", "c001"), "/ libres:", libres("2027-08-02-0900"))

if __name__ == "__main__":
    main()
