#!/usr/bin/env bash
# Consulta instantánea a Prometheus y la imprime en una línea por serie: ./q.sh 'sum by (route) (rate(http_requests_total[5m]))'
# PROM=http://localhost:9090 por defecto.
set -euo pipefail
curl -s "${PROM:-http://localhost:9090}/api/v1/query" --data-urlencode "query=$1" | python3 -I -c '
import json, sys
d = json.load(sys.stdin)
if d["status"] != "success":
    print("error:", d.get("error")); sys.exit(1)
r = d["data"]["result"]
if not r:
    print("(vacío)")
for s in r:
    m = {k: v for k, v in s["metric"].items() if k != "__name__"}
    print(json.dumps(m, ensure_ascii=False).replace("\"", ""), "=>", format(float(s["value"][1]), ".4g"))
'
