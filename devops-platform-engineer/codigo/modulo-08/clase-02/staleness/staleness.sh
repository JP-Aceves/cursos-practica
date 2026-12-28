#!/usr/bin/env bash
# Ejercicio 3: para el exporter y mide cuánto tarda cada serie en desaparecer de una consulta instantánea.
# Tarda unos 5 minutos y medio. PREFIJO da nombre a lo que crea; al terminar lo borra.
set -euo pipefail
cd "$(dirname "$0")"
P=${PREFIJO:-taquilla}-stale
trap 'docker rm -f $P-prom $P-exp >/dev/null 2>&1 || true; docker network rm $P >/dev/null 2>&1 || true' EXIT
docker network create "$P" >/dev/null
docker run -d --rm --name "$P-exp" --network "$P" --network-alias exporter -v "$PWD/exporter.py":/e.py:ro python:3.14-slim python -u /e.py >/dev/null
docker run -d --name "$P-prom" --network "$P" -v "$PWD/prometheus.yml":/etc/prometheus/prometheus.yml:ro -p 127.0.0.1:19091:9090 prom/prometheus:v3.13.5 >/dev/null
hay() { curl -s localhost:19091/api/v1/query --data-urlencode "query=$1" | python3 -c "import sys,json;print(len(json.load(sys.stdin)['data']['result']))"; }
until [[ "$(curl -s localhost:19091/-/ready)" == *Ready* ]]; do sleep 1; done
sleep 20
echo "antes de parar: sin_marca=$(hay sin_marca) con_marca=$(hay con_marca)"
docker stop -t 1 "$P-exp" >/dev/null
parada=$(date +%s)
sin=""; con=""
while [[ -z "$sin" || -z "$con" ]]; do
  if [[ -z "$sin" && "$(hay sin_marca)" == 0 ]]; then sin=$(( $(date +%s) - parada )); echo "sin_marca desaparece a los $sin s de parar el exporter"; fi
  if [[ -z "$con" && "$(hay con_marca)" == 0 ]]; then con=$(( $(date +%s) - parada )); echo "con_marca desaparece a los $con s de parar el exporter"; fi
  sleep 1
done
