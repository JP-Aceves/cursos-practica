"""Una cola entrega al menos una vez. Lo que pasa cuando entrega dos."""
import json
import time
import uuid

import boto3

sqs = boto3.client("sqs")
base = boto3.client("dynamodb")
TABLA = "muelle-prod-reservas"

def crear(visible=2, intentos=3):
    """Cola de pedidos con su cola de fallidos. Dos segundos escondido, para verlo sin esperar."""
    nombre = f"ensayo-{uuid.uuid4().hex[:6]}"
    mala = sqs.create_queue(QueueName=nombre + "-fallidos")["QueueUrl"]
    arn = sqs.get_queue_attributes(QueueUrl=mala, AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
    buena = sqs.create_queue(QueueName=nombre, Attributes={
        "VisibilityTimeout": str(visible), "RedrivePolicy": json.dumps({"deadLetterTargetArn": arn, "maxReceiveCount": intentos})})
    return buena["QueueUrl"], mala

def recibir(url):
    r = sqs.receive_message(QueueUrl=url, MaxNumberOfMessages=1, AttributeNames=["ApproximateReceiveCount"])
    return (r.get("Messages") or [None])[0]

def primera_vez(pedido):
    """Apunta el pedido. Si ya estaba, dice que no: es la marca que evita cobrar dos veces."""
    try:
        base.put_item(TableName=TABLA, Item={"pk": {"S": f"PEDIDO#{pedido}"}, "sk": {"S": "COBRADO"}},
                      ConditionExpression="attribute_not_exists(pk)")
        return True
    except base.exceptions.ConditionalCheckFailedException:
        return False

def lento(url, con_marca):
    """El primer trabajador tarda más de lo que el mensaje pasa escondido. Un segundo lo coge."""
    pedido, cobros = uuid.uuid4().hex[:8], 0
    sqs.send_message(QueueUrl=url, MessageBody=json.dumps({"pedido": pedido}))
    uno = recibir(url)
    cobros += not con_marca or primera_vez(pedido)
    time.sleep(2.3)                                  # el cobro tarda; el mensaje vuelve a salir
    dos = recibir(url)
    cobros += bool(dos) and (not con_marca or primera_vez(pedido))
    for m in (uno, dos):
        if m:
            sqs.delete_message(QueueUrl=url, ReceiptHandle=m["ReceiptHandle"])
    return cobros

def envenenado(url, mala):
    """Un pedido que siempre falla. A la tercera deja de estorbar."""
    sqs.send_message(QueueUrl=url, MessageBody="esto no es un pedido")
    vistas = 0
    while m := recibir(url):
        vistas = int(m["Attributes"]["ApproximateReceiveCount"])
        try:
            json.loads(m["Body"])
        except json.JSONDecodeError:
            sqs.change_message_visibility(QueueUrl=url, ReceiptHandle=m["ReceiptHandle"], VisibilityTimeout=0)
    apartados = sqs.get_queue_attributes(QueueUrl=mala, AttributeNames=["ApproximateNumberOfMessages"])["Attributes"]
    return vistas, int(apartados["ApproximateNumberOfMessages"])

def vaciar(entran, atiende, segundos):
    """Cuánto se acumula en el pico y cuánto tarda en vaciarse después."""
    acumulado = max(0, entran - atiende) * segundos
    return acumulado, acumulado / atiende / 60

def main():
    buena, mala = crear()
    print("cobros con un trabajador lento, sin marca:", lento(buena, False))
    print("cobros con un trabajador lento, con marca:", lento(buena, True))
    print("pedido roto: visto %d veces, apartados %d" % envenenado(buena, mala))
    for ritmo in (5, 10, 20, 40):
        n, m = vaciar(40, ritmo, 600)
        print(f"atendiendo {ritmo:>2} por segundo: {n:>6} esperando al acabar el pico, {m:>5.0f} minutos para vaciar")

if __name__ == "__main__":
    main()
