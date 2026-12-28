"""Una venta en varios pasos que sabe deshacerse. Los pasos los lleva un servicio, no un programa tuyo."""
import json
import time
import uuid

import boto3

TABLA = "muelle-prod-reservas"
ROL = "arn:aws:iam::123456789012:role/muelle-flujo"

def paso(accion, **parametros):
    return {"Type": "Task", "Resource": f"arn:aws:states:::{accion}", "Parameters": parametros, "ResultPath": None}

PLAZAS = {"pk": {"S.$": "$.salida"}, "sk": {"S": "PLAZAS"}}
UNA = {":una": {"N": "1"}}
FLUJO = {
    "StartAt": "Reservar",
    "States": {
        "Reservar": paso("dynamodb:updateItem", TableName=TABLA, Key=PLAZAS, UpdateExpression="SET libres = libres - :una",
                         ConditionExpression="libres >= :una", ExpressionAttributeValues=UNA)
        | {"Catch": [{"ErrorEquals": ["DynamoDB.ConditionalCheckFailedException"], "Next": "SinPlazas"}], "Next": "Cobrar"},
        "Cobrar": {"Type": "Choice", "Choices": [{"Variable": "$.tarjeta", "StringEquals": "rechazada", "Next": "DevolverPlaza"}],
                   "Default": "Apuntar"},
        "Apuntar": paso("dynamodb:putItem", TableName=TABLA, Item={"pk": {"S.$": "$.salida"}, "sk": {"S.$": "$.reserva"}}) | {"Next": "Vendido"},
        "DevolverPlaza": paso("dynamodb:updateItem", TableName=TABLA, Key=PLAZAS, UpdateExpression="SET libres = libres + :una",
                              ExpressionAttributeValues=UNA) | {"Next": "PagoRechazado"},
        "Vendido": {"Type": "Succeed"},
        "SinPlazas": {"Type": "Fail", "Error": "SinPlazas"},
        "PagoRechazado": {"Type": "Fail", "Error": "PagoRechazado"},
    },
}

def crear():
    pasos = boto3.client("stepfunctions")
    return pasos.create_state_machine(name=f"venta-{uuid.uuid4().hex[:6]}", definition=json.dumps(FLUJO), roleArn=ROL)["stateMachineArn"]

def vender(maquina, salida, cliente, tarjeta="buena"):
    """Lanza la venta, espera y devuelve cómo acabó y por dónde pasó."""
    pasos = boto3.client("stepfunctions")
    entrada = {"salida": f"SALIDA#{salida}", "reserva": f"RESERVA#{cliente}", "tarjeta": tarjeta}
    e = pasos.start_execution(stateMachineArn=maquina, name=uuid.uuid4().hex, input=json.dumps(entrada))["executionArn"]
    for _ in range(100):
        r = pasos.describe_execution(executionArn=e)
        if r["status"] != "RUNNING":
            break
        time.sleep(0.05)
    camino = [h["stateEnteredEventDetails"]["name"] for h in pasos.get_execution_history(executionArn=e)["events"] if "stateEnteredEventDetails" in h]
    return r["status"], camino

def avisar(salida):
    """Se publica lo que ha pasado. Quien lo quiera, que se apunte."""
    bus, sqs = boto3.client("events"), boto3.client("sqs")
    colas = {}
    for oyente, filtro in (("billetes", ["ReservaPagada"]), ("contabilidad", ["ReservaPagada", "ReservaAnulada"])):
        url = sqs.create_queue(QueueName=f"oye-{oyente}")["QueueUrl"]
        sqs.purge_queue(QueueUrl=url)
        arn = sqs.get_queue_attributes(QueueUrl=url, AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
        bus.put_rule(Name=oyente, EventPattern=json.dumps({"source": ["muelle.reservas"], "detail-type": filtro}))
        bus.put_targets(Rule=oyente, Targets=[{"Id": "cola", "Arn": arn}])
        colas[oyente] = url
    for tipo in ("ReservaPagada", "ReservaAnulada", "BarcoRetrasado"):
        bus.put_events(Entries=[{"Source": "muelle.reservas", "DetailType": tipo, "Detail": json.dumps({"salida": salida})}])
    time.sleep(0.5)
    cuantos = "ApproximateNumberOfMessages"
    return {o: int(sqs.get_queue_attributes(QueueUrl=u, AttributeNames=[cuantos])["Attributes"][cuantos]) for o, u in colas.items()}

def main():
    from datos import abrir, libres
    salida, maquina = "2027-08-03-0900", crear()
    abrir(salida, 1)
    for cliente, tarjeta in (("ana", "rechazada"), ("ana", "buena"), ("leo", "buena")):
        estado, camino = vender(maquina, salida, cliente, tarjeta)
        print(f"{cliente}, tarjeta {tarjeta:<10}{estado:<10} {' → '.join(camino)}  libres: {libres(salida)}")
    print("avisos que recibe cada uno:", avisar(salida))

if __name__ == "__main__":
    main()
