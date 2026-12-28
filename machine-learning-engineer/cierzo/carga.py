"""Muchos clientes a la vez contra el servicio: cuántas respuestas por segundo y cuánto espera el que más espera."""
import sys
import threading
import time

import httpx
import numpy as np

ENVIO = {"centro": "Madrid", "km": 310, "kilos": 4.2, "hora": 18.5, "lluvia_mm": 6, "carga": 0.81}


def cliente(url, fin, tiempos):
    with httpx.Client(base_url=url) as c:
        while time.perf_counter() < fin:
            a = time.perf_counter()
            c.post("/envios/riesgo", json=ENVIO).raise_for_status()
            tiempos.append((time.perf_counter() - a) * 1000)


def main(url="http://localhost:8000", segundos=6):
    for a_la_vez in (1, 4, 16, 64):
        tiempos, fin = [], time.perf_counter() + segundos
        hilos = [threading.Thread(target=cliente, args=(url, fin, tiempos)) for _ in range(a_la_vez)]
        [h.start() for h in hilos]
        [h.join() for h in hilos]
        p50, p95 = np.percentile(tiempos, [50, 95])
        print(f"{a_la_vez:3} a la vez: {len(tiempos) / segundos:5.0f} por segundo · p50 {p50:6.1f} ms · p95 {p95:6.1f} ms")


if __name__ == "__main__":
    main(*sys.argv[1:])
