"""Consume `pedidos` en el grupo `carga-pedidos` y lo carga en el almacén; confirma el offset después de guardar."""
import argparse
import json
import os
import signal
import sys
import time

import psycopg
from confluent_kafka import Consumer

DSN = os.environ.get("ALMACEN_DSN", "postgresql://datos:datos_prueba@localhost:47310/datos")

DDL = """
CREATE TABLE IF NOT EXISTS eventos_pedido (
    evento_id uuid PRIMARY KEY,
    tipo text NOT NULL,
    pedido_id bigint NOT NULL,
    cliente_id bigint NOT NULL,
    importe_centimos bigint NOT NULL,
    ocurrido_en timestamptz NOT NULL,
    enviado_en timestamptz NOT NULL,
    particion int NOT NULL,
    posicion bigint NOT NULL,
    cargado_en timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS eventos_pedido_ingenuo (LIKE eventos_pedido INCLUDING DEFAULTS);
"""

COLUMNAS = "evento_id, tipo, pedido_id, cliente_id, importe_centimos, ocurrido_en, enviado_en, particion, posicion"
MARCADORES = ", ".join(["%s"] * 9)
SQL_IDEMPOTENTE = f"INSERT INTO eventos_pedido ({COLUMNAS}) VALUES ({MARCADORES}) ON CONFLICT (evento_id) DO NOTHING"
SQL_INGENUO = f"INSERT INTO eventos_pedido_ingenuo ({COLUMNAS}) VALUES ({MARCADORES})"


def fila(mensaje) -> tuple:
    e = json.loads(mensaje.value())
    return (e["evento_id"], e["tipo"], e["pedido_id"], e["cliente_id"], e["importe_centimos"],
            e["ocurrido_en"], e["enviado_en"], mensaje.partition(), mensaje.offset())


def guardar(conexion, mensajes, ingenuo: bool) -> int:
    """Guarda el lote en una sola transacción y devuelve cuántas filas nuevas entraron."""
    sql = SQL_INGENUO if ingenuo else SQL_IDEMPOTENTE
    with conexion.transaction(), conexion.cursor() as cursor:
        cursor.executemany(sql, [fila(m) for m in mensajes])
        return cursor.rowcount


def caer_si_toca(args, leidos: int, donde: str) -> None:
    """Simula que el proceso muere de golpe, sin cerrar el consumidor."""
    if args.caer_tras and leidos >= args.caer_tras:
        print(f"cae con {leidos} mensajes leídos, {donde}")
        os._exit(1)


def parar(*_):
    """SIGTERM, la señal con la que un contenedor pide parar, se trata como Ctrl+C: cierra el consumidor."""
    raise KeyboardInterrupt


ESTADO = {"asignado": False}


def al_asignar(consumidor, particiones):
    ESTADO["asignado"] = ESTADO["asignado"] or bool(particiones)
    print("asignadas:", sorted(p.partition for p in particiones))


def al_revocar(consumidor, particiones):
    print("revocadas:", sorted(p.partition for p in particiones))


def main() -> None:
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--broker", default="localhost:47360")
    cli.add_argument("--topic", default="pedidos")
    cli.add_argument("--grupo", default="carga-pedidos")
    cli.add_argument("--lote", type=int, default=100, help="mensajes por lote")
    cli.add_argument("--confirmar", choices=["despues", "antes", "auto"], default="despues")
    cli.add_argument("--ingenuo", action="store_true", help="INSERT sin ON CONFLICT, en otra tabla")
    cli.add_argument("--pausa", type=float, default=0.0, help="segundos de espera por mensaje")
    cli.add_argument("--caer-tras", type=int, default=0, help="muere de golpe al llegar a N mensajes leídos")
    cli.add_argument("--protocolo", choices=["classic", "consumer"], default="classic")
    cli.add_argument("--hasta-vacio", action="store_true", help="sale al quedarse sin mensajes, ya con particiones")
    args = cli.parse_args()
    signal.signal(signal.SIGTERM, parar)
    sys.stdout.reconfigure(line_buffering=True)  # una caída de golpe no pierde lo ya impreso

    consumidor = Consumer({
        "bootstrap.servers": args.broker,
        "broker.address.family": "v4",  # Docker publica el puerto solo en IPv4; sin esto, localhost prueba antes ::1
        "group.id": args.grupo,
        "group.protocol": args.protocolo,
        "auto.offset.reset": "earliest",
        "enable.auto.commit": args.confirmar == "auto",
    })
    consumidor.subscribe([args.topic], on_assign=al_asignar, on_revoke=al_revocar)

    guardados = 0
    with psycopg.connect(DSN, autocommit=True) as conexion:
        conexion.execute(DDL)
        try:
            while True:
                mensajes = consumidor.consume(num_messages=args.lote, timeout=2.0)
                for m in mensajes:
                    if m.error() is not None:
                        raise RuntimeError(m.error())
                if not mensajes:
                    if args.hasta_vacio and ESTADO["asignado"]:
                        break
                    continue
                if args.confirmar == "antes":
                    consumidor.commit(asynchronous=False)
                    caer_si_toca(args, guardados + len(mensajes), "después de confirmar y antes de guardar")
                if args.pausa:
                    time.sleep(args.pausa * len(mensajes))
                if args.confirmar == "auto":
                    caer_si_toca(args, guardados + len(mensajes), "durante el proceso, ya confirmados los offsets")
                nuevas = guardar(conexion, mensajes, args.ingenuo)
                guardados += len(mensajes)
                if args.confirmar == "despues":
                    caer_si_toca(args, guardados, "después de guardar y antes de confirmar")
                    consumidor.commit(asynchronous=False)
                print(f"lote de {len(mensajes)}: {nuevas} filas nuevas; total leído {guardados}")
        except KeyboardInterrupt:
            pass
        finally:
            consumidor.close()


if __name__ == "__main__":
    main()
