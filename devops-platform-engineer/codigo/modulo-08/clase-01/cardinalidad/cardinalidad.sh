#!/usr/bin/env bash
# Mide cuántas series y cuánta memoria cuesta una etiqueta user_id. Uso: ./cardinalidad.sh [usuarios]  (por defecto 3000)
# PREFIJO da nombre a lo que crea (taquilla por defecto); al terminar lo borra todo.
set -euo pipefail
cd "$(dirname "$0")"
P=${PREFIJO:-taquilla}-card
N=${1:-3000}
D=$(mktemp -d)
trap 'docker rm -f $P-prom $P-sin $P-con >/dev/null 2>&1 || true; docker network rm $P >/dev/null 2>&1 || true; rm -r "$D"' EXIT
cp prometheus-sin.yml "$D/prometheus.yml"
docker network create "$P" >/dev/null
for v in sin con; do
  u=0; [[ $v == con ]] && u=$N
  docker run -d --rm --name "$P-$v" --network "$P" --network-alias "exp-$v" -e USUARIOS=$u \
    -v "$PWD/exporter.py":/e.py:ro python:3.14-slim python -u /e.py >/dev/null
done
docker run -d --name "$P-prom" --network "$P" -v "$D":/c:ro -p 127.0.0.1:19090:9090 \
  prom/prometheus:v3.13.5 --config.file=/c/prometheus.yml --web.enable-lifecycle >/dev/null
consulta() { curl -s localhost:19090/api/v1/query --data-urlencode "query=$1" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['result'][0]['value'][1])"; }
until [[ "$(curl -s localhost:19090/-/ready)" == *Ready* ]]; do sleep 1; done
sleep 30
echo "sin user_id: series=$(consulta 'prometheus_tsdb_head_series') memoria_MiB=$(( $(consulta 'process_resident_memory_bytes')/1048576 ))"
cp prometheus-con.yml "$D/prometheus.yml"; curl -s -X POST localhost:19090/-/reload
sleep 40
echo "con user_id ($N usuarios): series=$(consulta 'prometheus_tsdb_head_series') memoria_MiB=$(( $(consulta 'process_resident_memory_bytes')/1048576 ))"
echo "por trabajo: $(curl -s localhost:19090/api/v1/query --data-urlencode 'query=scrape_samples_scraped' | python3 -c "import sys,json;print({r['metric']['job']:r['value'][1] for r in json.load(sys.stdin)['data']['result']})")"
