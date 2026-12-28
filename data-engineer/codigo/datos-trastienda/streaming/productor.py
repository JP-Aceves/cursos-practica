"""Un productor de pedidos para el topic `pedidos`: clave cliente_id, acks=all y un aviso por entrega."""
import argparse
import json
import random
import uuid
from datetime import datetime, timezone

from confluent_kafka import Producer

PRIMER_PEDIDO = 9_000_001


def evento(semilla: random.Random, pedido_id: int) -> dict:
    """Un `pedido_creado` con la forma de los eventos de `trastienda eventos`."""
    ahora = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    return {
        "evento_id": str(uuid.UUID(int=semilla.getrandbits(128), version=4)),
        "tipo": "pedido_creado",
        "pedido_id": pedido_id,
        "cliente_id": semilla.randint(1, 5000),
        "importe_centimos": semilla.randint(500, 40000),
        "ocurrido_en": ahora,
        "enviado_en": ahora,
    }


def al_entregar(error, mensaje):
    if error is not None:
        print("FALLO:", error)
    else:
        print(f"cliente {mensaje.key().decode():>4} -> partición {mensaje.partition()}, offset {mensaje.offset()}")


def main() -> None:
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--broker", default="localhost:47360")
    cli.add_argument("--topic", default="pedidos")
    cli.add_argument("--n", type=int, default=10)
    cli.add_argument("--semilla", type=int, default=1)
    cli.add_argument("--reparto", default="murmur2_random", help="el partitioner del cliente")
    args = cli.parse_args()

    productor = Producer({
        "bootstrap.servers": args.broker,
        "broker.address.family": "v4",  # Docker publica el puerto solo en IPv4; sin esto, localhost prueba antes ::1
        "acks": "all",
        "enable.idempotence": True,
        "partitioner": args.reparto,  # murmur2_random es el reparto del cliente de Java
    })
    semilla = random.Random(args.semilla)
    for i in range(args.n):
        e = evento(semilla, PRIMER_PEDIDO + i)
        productor.produce(args.topic, key=str(e["cliente_id"]), value=json.dumps(e), on_delivery=al_entregar)
        productor.poll(0)  # ejecuta los avisos de las entregas que ya han vuelto
    pendientes = productor.flush(10)
    print("sin entregar al terminar:", pendientes)


if __name__ == "__main__":
    main()
