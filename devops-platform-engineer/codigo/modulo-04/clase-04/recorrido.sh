#!/usr/bin/env bash
# Registro, login y una compra por la entrada (Gateway API), y el correo que escribe el worker.
# Uso: recorrido.sh [host] [namespace]
set -euo pipefail
host="${1:-taquilla-dev.local}"; ns="${2:-taquilla-dev}"
svc="$(kubectl get svc -n envoy-gateway-system \
  -l gateway.envoyproxy.io/owning-gateway-name=entrada,gateway.envoyproxy.io/owning-gateway-namespace=infraestructura \
  -o jsonpath='{.items[0].metadata.name}')"
kubectl port-forward -n envoy-gateway-system "svc/$svc" 8888:80 >/dev/null &
pf=$!; trap 'kill $pf 2>/dev/null; rm -f /tmp/jar-k8s.txt' EXIT
# El túnel tarda en abrirse, más en una máquina cargada: se espera a que responda (hasta 10 s).
for _ in $(seq 20); do curl -s -o /dev/null http://127.0.0.1:8888/ && break; sleep 0.5; done
U="http://127.0.0.1:8888"; H="Host: $host"; J='content-type: application/json'
echo '--- registro y login'
curl -s -o /dev/null -w '%{http_code}\n' -H "$H" "$U/auth/registro" -H "$J" \
  -d '{"email":"ana@example.com","contrasena":"el tren sale del anden dos"}'
curl -s -o /dev/null -w '%{http_code}\n' -H "$H" -c /tmp/jar-k8s.txt "$U/auth/login" -H "$J" \
  -d '{"email":"ana@example.com","contrasena":"el tren sale del anden dos"}'
echo '--- una compra'
curl -s -w '\n%{http_code}\n' -H "$H" -b /tmp/jar-k8s.txt "$U/compras" -H "$J" \
  -H "Idempotency-Key: k8s-$(date +%s)" -d '{"eventoId":1,"cantidad":2}'
sleep 3
echo '--- lo que escribió el worker'
kubectl logs -n "$ns" deploy/worker --since=30s | grep -E 'confirmacion|correo' || true
