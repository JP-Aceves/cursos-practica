#!/usr/bin/env bash
# Simulacro de incidente: una versión mala de Taquilla (FALLO_5XX=0.4 responde 503 a cuatro de cada diez peticiones),
# la primera página de burn rate, el diagnóstico con las tres señales, la vuelta atrás y el fin de las páginas.
# Deja la línea de tiempo en UTC. Necesita la pila arriba y la carga en marcha (docker compose --profile carga up -d).
# PROYECTO es el nombre del proyecto de Compose (observabilidad por defecto). Puede tardar más de media hora:
# la página de la ventana de 6 horas no se apaga hasta que su ventana corta (30 min) queda limpia.
set -euo pipefail
cd "$(dirname "$0")/../pila"
C="docker compose -p ${PROYECTO:-observabilidad}"
PROM=http://localhost:9090
AM=http://localhost:9093
marca() { printf '%s %s\n' "$(date -u +%H:%M:%S)" "$1"; }
q() { curl -s "$PROM/api/v1/query" --data-urlencode "query=$1" | python3 -I -c '
import json, sys
r = json.load(sys.stdin)["data"]["result"]
print(format(float(r[0]["value"][1]), ".4g") if r else "sin datos")'; }
# Alertas activas (sin silenciar ni inhibir); con un filtro de Alertmanager opcional
alertas() { curl -s -G "$AM/api/v2/alerts" --data-urlencode active=true --data-urlencode silenced=false \
  --data-urlencode inhibited=false ${1:+--data-urlencode "filter=$1"} |
  python3 -I -c 'import json,sys;print(" ".join(sorted(a["labels"]["alertname"] for a in json.load(sys.stdin))) or "ninguna")'; }
paginas() { alertas 'alertname=~"PresupuestoQuema.*"' | sed 's/PresupuestoQuemaLenta *//; s/^$/ninguna/'; }   # las de burn rate que despiertan
ratios() { echo "5 min: $(q 'job:slo_errors_per_request:ratio_rate5m'), 1 h: $(q 'job:slo_errors_per_request:ratio_rate1h')"; }

inicio=$(date +%s)
marca "ESTADO     $(ratios); alertas activas: $(alertas)"
marca "CAMBIO     despliegue de la versión con FALLO_5XX=0.4"
FALLO_5XX=0.4 $C up -d api >/dev/null 2>&1

until [[ "$(paginas)" != ninguna ]]; do sleep 2; done
marca "ALERTA     primera página: $(paginas); $(ratios)"

marca "DIAGNOSTICO 5xx por segundo: $(q 'sum(rate(http_requests_total{code=~"5.."}[1m]))')"
loki503() { curl -s -G localhost:3100/loki/api/v1/query --data-urlencode \
  'query=sum(count_over_time({job="taquilla", servicio="api"} | json | __error__="" | res_statusCode="503" [2m]))' |
  python3 -I -c 'import json,sys;r=json.load(sys.stdin)["data"]["result"];print(r[0]["value"][1] if r else 0)'; }
for _ in $(seq 1 20); do n=$(loki503); [[ $n != 0 ]] && break; sleep 3; done   # los logs llegan con unos segundos de retraso
echo "           Loki: líneas con 503 en 2 min: $n"
curl -s -G localhost:3200/api/search --data-urlencode 'q={ resource.service.name = "taquilla-api" && status = error }' \
  --data-urlencode limit=1 | python3 -I -c 'import json,sys
for t in json.load(sys.stdin)["traces"]:
    print("           Tempo: traza con status = error:", t["traceID"], t["rootTraceName"], t["durationMs"], "ms")'

marca "MITIGACION vuelta atrás: se despliega otra vez con FALLO_5XX=0"
FALLO_5XX=0 $C up -d api >/dev/null 2>&1
sin5xx() { local v; v=$(q 'sum(rate(http_requests_total{code=~"5.."}[30s]))'); [[ $v == 0 || $v == "sin datos" ]]; }
until sin5xx; do sleep 2; done
marca "EFECTO     ya no hay 5xx en los últimos 30 s"

# Cada cambio en las páginas activas, hasta que no quede ninguna
antes=$(paginas)
while [[ "$antes" != ninguna ]]; do
  sleep 5
  ahora=$(paginas)
  [[ "$ahora" != "$antes" ]] && marca "PAGINAS    activas: $ahora; $(ratios)"
  antes=$ahora
done
marca "SIGUEN     alertas activas: $(alertas) (los tickets no despiertan a nadie)"
sleep 40   # Alertmanager agrupa los avisos: la resolución llega con el siguiente group_interval
echo "Lo que recibió el receptor durante el simulacro (hora, ruta, estado, alerta y gravedad):"
$C logs receptor --no-log-prefix --since "$(( $(date +%s) - inicio ))s" | cut -d" " -f1-5
