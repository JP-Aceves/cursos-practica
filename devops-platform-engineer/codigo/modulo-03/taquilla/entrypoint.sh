#!/usr/bin/env bash
# entrypoint: prepara lo que la aplicación necesita y le entrega el proceso con exec.
# Con ESPERAR=host:puerto espera (hasta ESPERAR_PLAZO segundos) a que ese puerto acepte conexiones.
set -euo pipefail

esperar() {
  local destino="$1" plazo="$2" host port i
  host="${destino%:*}"
  port="${destino##*:}"
  for ((i = 0; i < plazo; i++)); do
    if (exec 3<>"/dev/tcp/$host/$port") 2>/dev/null; then return 0; fi
    sleep 1
  done
  echo "entrypoint: $destino no responde tras ${plazo}s" >&2
  return 1
}

[[ -z "${ESPERAR:-}" ]] || esperar "$ESPERAR" "${ESPERAR_PLAZO:-30}"
exec "$@"
