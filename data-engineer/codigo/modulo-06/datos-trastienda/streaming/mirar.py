"""Lee un topic entero, sin grupo ni commit, y cuenta repetidos, retrasos y reparto de claves."""
import argparse
import json
from collections import Counter
from datetime import datetime

from confluent_kafka import Consumer, TopicPartition


def instante(texto: str) -> datetime:
    return datetime.fromisoformat(texto.replace("Z", "+00:00"))


cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("--broker", default="localhost:47360")
cli.add_argument("--topic", default="pedidos")
args = cli.parse_args()

consumidor = Consumer({
    "bootstrap.servers": args.broker, "group.id": "mirar-sin-commit",
    "enable.auto.commit": False, "broker.address.family": "v4",
})
metadatos = consumidor.list_topics(args.topic, timeout=10).topics[args.topic]
fin = {}
for particion in metadatos.partitions:
    _, alto = consumidor.get_watermark_offsets(TopicPartition(args.topic, particion), timeout=10)
    fin[particion] = alto
consumidor.assign([TopicPartition(args.topic, p, 0) for p in fin])

eventos, por_particion = [], Counter()
pendientes = {p for p, alto in fin.items() if alto > 0}
while pendientes:
    mensaje = consumidor.poll(1.0)
    if mensaje is None or mensaje.error():
        continue
    eventos.append(json.loads(mensaje.value()))
    por_particion[mensaje.partition()] += 1
    if mensaje.offset() + 1 >= fin[mensaje.partition()]:
        pendientes.discard(mensaje.partition())
consumidor.close()

ids = Counter(e["evento_id"] for e in eventos)
retraso = [(instante(e["enviado_en"]) - instante(e["ocurrido_en"])).total_seconds() for e in eventos]
clientes = Counter(e["cliente_id"] for e in eventos)
print("eventos leídos:", len(eventos), "| evento_id distintos:", len(ids))
print("por tipo:", dict(Counter(e["tipo"] for e in eventos)))
print("por partición:", dict(sorted(por_particion.items())))
print("con retraso de más de 30 s:", sum(1 for r in retraso if r > 30), "| retraso máximo:", round(max(retraso)), "s")
pocos = sum(n for c, n in clientes.items() if c <= 20)
print("clientes 1 a 20:", round(100 * pocos / len(eventos)), "% de los eventos")
