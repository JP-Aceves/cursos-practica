#!/usr/bin/env bash
# Muestra el estado del Rollout cada N segundos, sin colores, hasta que termina (Healthy) o aborta (Degraded).
# Uso: observar.sh [segundos entre muestras] [máximo de muestras]
set -uo pipefail
cada="${1:-20}"
maximo="${2:-30}"
for ((i = 1; i <= maximo; i++)); do
  echo "=== $(date +%H:%M:%S)"
  salida="$(kubectl argo rollouts get rollout api -n taquilla-dev --no-color 2>&1)"
  grep -E "^(Status|Message|  Step|  SetWeight|  ActualWeight)|ReplicaSet|AnalysisRun" <<<"$salida"
  case "$salida" in *"Healthy"*"Strategy"* | *"Degraded"*) break ;; esac
  sleep "$cada"
done
