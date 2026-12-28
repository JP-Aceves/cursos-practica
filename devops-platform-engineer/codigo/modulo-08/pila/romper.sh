#!/usr/bin/env bash
# Un test que pasa no prueba nada hasta que se rompe a propósito: copia las reglas, cambia 14.4 por 144 y repite el test.
set -euo pipefail
cd "$(dirname "$0")"
D=$(mktemp -d)
trap 'rm -r "$D"' EXIT
cp -r prometheus "$D/p"
sed -i.bak 's/(14.4 \* 0.001)/(144 * 0.001)/g' "$D/p/reglas/slo.yml"
docker run --rm -v "$D/p":/p -w /p --entrypoint promtool prom/prometheus:v3.13.5 test rules pruebas/slo.test.yml || echo "promtool terminó con código $?"
