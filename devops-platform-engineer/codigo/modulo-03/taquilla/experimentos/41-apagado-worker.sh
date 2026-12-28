#!/usr/bin/env bash
# «docker compose stop worker» con un trabajo de 20 s en marcha, con dos plazos.
# Desde la carpeta de Taquilla, con Compose arriba: experimentos/41-apagado-worker.sh
set -euo pipefail
ahora() { perl -MTime::HiRes=time -e 'printf "%.2f", time'; }
C="docker compose -f compose.yaml -f experimentos/compose.apagado.yaml"
for plazo in 10s 30s; do
  echo "== stop_grace_period: $plazo"
  PLAZO=$plazo $C up -d --no-deps api worker > /dev/null 2>&1
  sleep 3
  $C exec -T api node experimentos/40-encolar-lento.ts
  sleep 4
  inicio=$(ahora)
  PLAZO=$plazo $C stop worker > /dev/null 2>&1
  echo "compose stop: $(echo "$(ahora) - $inicio" | bc) s, código de salida $($C ps -a --format '{{.ExitCode}}' worker)"
  $C logs worker --no-log-prefix --since 40s | grep -E 'empieza|apagando|termina|cerrado'
done
