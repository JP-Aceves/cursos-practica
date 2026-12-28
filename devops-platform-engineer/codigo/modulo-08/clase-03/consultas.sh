#!/usr/bin/env bash
# De un log a su traza: LogQL en Loki, el trace_id de una línea y los spans de esa traza en Tempo.
# Ejecutar con la pila arriba y la carga en marcha. Los puertos son los de compose.yaml.
set -euo pipefail
cd "$(dirname "$0")/../pila"
LOKI=http://localhost:3100
TEMPO=http://localhost:3200

echo '$ LogQL: respuestas de la API por código en 5 minutos'
curl -s -G "$LOKI/loki/api/v1/query" --data-urlencode \
  'query=sum by (res_statusCode) (count_over_time({job="taquilla", servicio="api"} | json | __error__="" | res_statusCode!="" [5m]))' |
  python3 -I -c "
import sys, json
for r in sorted(json.load(sys.stdin)['data']['result'], key=lambda r: r['metric']['res_statusCode']):
    print(r['metric']['res_statusCode'], r['value'][1])"

echo '$ LogQL: la última línea de /compras con su trace_id'
LINEA=$(curl -s -G "$LOKI/loki/api/v1/query_range" --data-urlencode \
  'query={job="taquilla", servicio="api"} | json | req_url="/compras" | trace_id!="" | line_format "{{.res_statusCode}} {{.req_method}} {{.req_url}} trace_id={{.trace_id}}"' \
  --data-urlencode limit=1 | python3 -I -c "
import sys, json
print(json.load(sys.stdin)['data']['result'][0]['values'][0][1])")
echo "$LINEA"
TID=${LINEA##*trace_id=}

echo '$ curl -s $TEMPO/api/traces/$TID   (los spans, resumidos)'
TRAZA=$(mktemp)
for _ in $(seq 1 20); do
  if curl -sf "$TEMPO/api/traces/$TID" -o "$TRAZA"; then break; fi
  sleep 3
done
python3 -I -c "
import sys, json
d = json.load(open(sys.argv[1]))
for b in d['batches']:
    for ss in b['scopeSpans']:
        for s in ss['spans']:
            ms = (int(s['endTimeUnixNano']) - int(s['startTimeUnixNano'])) / 1e6
            padre = s.get('parentSpanId', '')[:6] or '-'
            print(f\"{s['name'][:58]:58} {ms:8.2f} ms  span={s['spanId'][:6]} padre={padre}\")" "$TRAZA"
rm -f "$TRAZA"

echo '$ TraceQL: trazas de la API de más de 60 ms'
curl -s -G "$TEMPO/api/search" --data-urlencode 'q={ resource.service.name = "taquilla-api" && duration > 60ms }' --data-urlencode limit=3 |
  python3 -I -c "
import sys, json
for t in json.load(sys.stdin)['traces']:
    print(t['traceID'], t['rootTraceName'], t['durationMs'], 'ms')"
