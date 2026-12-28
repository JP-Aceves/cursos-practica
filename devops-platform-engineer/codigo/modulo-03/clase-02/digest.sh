#!/usr/bin/env bash
# Etiqueta frente a digest: una etiqueta se mueve; un digest, no. Y promover no cambia el digest.
# Uso: PUERTO=5001 bash digest.sh sha256:<digest del índice de Taquilla>
set -euo pipefail
R="localhost:${PUERTO:-5001}/taquilla"
D="${1:?uso: digest.sh sha256:...}"
digest() { docker buildx imagetools inspect "$1" --format '{{.Manifest.Digest}}'; }

docker buildx imagetools create -t "$R:estable" "$R@$D" >/dev/null 2>&1
echo "estable apunta a:      $(digest "$R:estable")"
# Una copia con otra anotación es otro índice: otro digest.
docker buildx imagetools create --annotation "index:org.opencontainers.image.description=copia" \
  -t "$R:copia" "$R@$D" >/dev/null 2>&1
docker buildx imagetools create -t "$R:estable" "$R:copia" >/dev/null 2>&1
echo "estable ahora apunta:  $(digest "$R:estable")"
echo "el digest antiguo sigue: $(digest "$R@$D")"
