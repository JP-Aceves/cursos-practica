#!/usr/bin/env bash
# instalar: copia salud.sh, su lista de servicios y las unidades del timer. Idempotente:
# ejecutarlo dos veces deja el mismo estado y la segunda no toca nada.
# Con RAIZ=/ruta instala bajo esa carpeta y no llama a systemctl (para probarlo sin root).
set -euo pipefail
readonly RAIZ="${RAIZ:-}"
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1
cambios=0

poner() { # origen destino modo
  local origen="$1" destino="$RAIZ$2" modo="$3"
  if [[ -f "$destino" ]] && cmp -s "$origen" "$destino"; then
    echo "sin cambios: $2"
    return 0
  fi
  install -D -m "$modo" "$origen" "$destino"
  echo "instalado:   $2"
  cambios=$((cambios + 1))
}

poner salud.sh /opt/salud/salud.sh 0755
poner servicios.json /opt/salud/servicios.json 0644
poner systemd/salud.service /etc/systemd/system/salud.service 0644
poner systemd/salud.timer /etc/systemd/system/salud.timer 0644

if [[ -z "$RAIZ" ]]; then
  if ((cambios > 0)); then systemctl daemon-reload; fi
  systemctl enable --now salud.timer
fi
