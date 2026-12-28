#!/usr/bin/env bash
# promtool de la misma versión que el servidor, sin instalar nada: ./promtool.sh check rules reglas/slo.yml
# Los comodines (pruebas/*.test.yml, entre comillas) se expanden dentro de la carpeta prometheus/.
set -euo pipefail
cd "$(dirname "$0")/prometheus"
args=()
for a in "$@"; do
  if [[ $a == *'*'* ]]; then
    # shellcheck disable=SC2206
    args+=($a)
  else
    args+=("$a")
  fi
done
exec docker run --rm -v "$PWD":/p -w /p --entrypoint promtool prom/prometheus:v3.13.5 "${args[@]}"
