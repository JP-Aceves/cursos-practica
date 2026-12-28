#!/usr/bin/env bash
# Para la API, espera a que salten ApiCaida (page) y TaquillaSinSeries (ticket), enseña qué ve Alertmanager y qué recibe
# cada receptor, y la vuelve a arrancar. PROYECTO es el nombre del proyecto de Compose (observabilidad por defecto).
set -euo pipefail
cd "$(dirname "$0")/../pila"
C="docker compose -p ${PROYECTO:-observabilidad}"
hora() { date -u +%H:%M:%S; }   # en UTC, como el receptor
cuantas() { curl -s localhost:9093/api/v2/alerts | python3 -I -c 'import json,sys;print(len(json.load(sys.stdin)))'; }
echo "$(hora) docker compose stop api"
$C stop -t 10 api >/dev/null 2>&1
until [[ "$(cuantas)" -ge 2 ]]; do sleep 2; done
sleep 12
echo "$(hora) alertas en Alertmanager:"
curl -s localhost:9093/api/v2/alerts | python3 -I -c '
import json, sys
for a in json.load(sys.stdin):
    print(" ", a["labels"]["alertname"], a["labels"]["severity"], "estado:", a["status"]["state"], "inhibida por:", a["status"]["inhibitedBy"] or "-")'
echo "$(hora) lo que recibió el receptor:"
$C logs receptor --no-log-prefix --since 2m | cut -d" " -f1-5   # hora, ruta, estado, alerta y gravedad
echo "$(hora) docker compose start api"
$C start api >/dev/null 2>&1
until [[ "$(cuantas)" -eq 0 ]]; do sleep 2; done
echo "$(hora) sin alertas activas"
sleep 40
echo "$(hora) lo que recibió el receptor, con las resoluciones:"
$C logs receptor --no-log-prefix --since 3m | cut -d" " -f1-5
