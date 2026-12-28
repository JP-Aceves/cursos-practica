#!/usr/bin/env bash
# Pone en los manifiestos del módulo el digest de TU imagen, el que dejó el módulo 03 en plataforma/digest.txt.
# El digest que traen los ficheros es el de la imagen con la que se escribió el curso: no existe en tu registro.
# Cambia las líneas «taquilla@sha256:…» (clases 01 a 04) y «digest: sha256:…» (overlays y values.yaml del chart).
# Uso: ./poner-digest.sh ../modulo-03/taquilla/plataforma/digest.txt
set -euo pipefail
ref="$(cat "${1:?Uso: poner-digest.sh <ruta de digest.txt>}")"   # localhost:5001/taquilla@sha256:…
digest="${ref##*@}"
[[ "$digest" =~ ^sha256:[0-9a-f]{64}$ ]] || { echo "digest no válido: $digest" >&2; exit 1; }
cd "$(dirname "$0")"
grep -rlE '(taquilla@|digest: )sha256:[0-9a-f]{64}' clase-0* taquilla \
  | while read -r f; do
      sed -i -E "s/(taquilla@|digest: )sha256:[0-9a-f]{64}/\1$digest/" "$f"
      echo "$f"
    done
