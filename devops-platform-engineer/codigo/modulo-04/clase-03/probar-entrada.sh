#!/usr/bin/env bash
# Prueba la entrada: port-forward al Service que crea Envoy Gateway y peticiones con la cabecera Host.
# Uso: probar-entrada.sh [host] [ruta]
set -euo pipefail
host="${1:-taquilla-dev.local}"; ruta="${2:-/health}"
svc="$(kubectl get svc -n envoy-gateway-system \
  -l gateway.envoyproxy.io/owning-gateway-name=entrada,gateway.envoyproxy.io/owning-gateway-namespace=infraestructura \
  -o jsonpath='{.items[0].metadata.name}')"
kubectl port-forward -n envoy-gateway-system "svc/$svc" 8888:80 >/dev/null &
pf=$!
trap 'kill $pf 2>/dev/null' EXIT
# El túnel tarda en abrirse, más en una máquina cargada: se espera a que responda (hasta 10 s).
for _ in $(seq 20); do curl -s -o /dev/null http://127.0.0.1:8888/ && break; sleep 0.5; done
curl -s -m 5 -i -H "Host: $host" "http://127.0.0.1:8888$ruta" | head -12
