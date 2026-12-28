#!/usr/bin/env bash
# Las consultas de la clase 02, una tras otra, con su salida. Necesita la pila y la carga en marcha.
set -euo pipefail
cd "$(dirname "$0")"
while IFS= read -r consulta; do
  [[ -z "$consulta" ]] && continue
  echo "\$ $consulta"
  ./q.sh "$consulta"
done <<'EOF'
sum by (route) (rate(http_requests_total[5m]))
increase(http_requests_total{route="/compras"}[1m])
sum(rate(http_requests_total{code=~"5.."}[5m]))
sum(rate(http_requests_total{code=~"5.."}[5m])) or vector(0)
job:http_request_errors_per_request:ratio_rate5m
histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))
histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))
histogram_quantile(0.99, sum by (le, route) (rate(http_request_duration_seconds_bucket[5m])))
sum(rate(http_request_duration_seconds_sum[5m])) / sum(rate(http_request_duration_seconds_count[5m]))
job:http_request_duration_seconds:histogram_quantile99_rate5m
http_request_duration_seconds_bucket{route="/eventos", le="1"}
http_request_duration_seconds_bucket{route="/eventos", le="1.0"}
EOF
