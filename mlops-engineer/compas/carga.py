"""Manda peticiones durante unos segundos y dice cuánto tardan. carga.py URL hilos segundos"""

import http.client
import json
import sys
import threading
import time
from collections import Counter
from urllib.parse import urlparse

SOCIO = json.dumps(
    {
        "centro": 3, "edad": 41, "plan": "basica", "cuota": 24, "meses": 8,
        "visitas_4s": 1, "visitas_previas_4s": 7, "dias_sin_venir": 19,
        "pagos_fallidos": 0,
    }
)  # fmt: skip
url, hilos, segundos = urlparse(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3])
tardan, codigos, versiones = [], Counter(), Counter()


def uno():
    fin = time.time() + segundos
    while time.time() < fin:
        t = time.perf_counter()
        try:
            c = http.client.HTTPConnection(url.hostname, url.port, timeout=5)
            c.request("POST", "/nota", SOCIO, {"content-type": "application/json"})
            r = c.getresponse()
            cuerpo = json.loads(r.read())
            codigos[r.status] += 1
            versiones[cuerpo.get("version")] += 1
            c.close()
        except (OSError, http.client.HTTPException) as e:
            codigos[type(e).__name__] += 1
        tardan.append(time.perf_counter() - t)


todos = [threading.Thread(target=uno) for _ in range(hilos)]
[h.start() for h in todos]
[h.join() for h in todos]
tardan.sort()
ms = [f"p{p} {tardan[int(len(tardan) * p / 100)] * 1000:.0f} ms" for p in (50, 95, 99)]
print(f"{len(tardan) / segundos:.0f} por segundo ·", " · ".join(ms))
print(dict(codigos), dict(versiones))
