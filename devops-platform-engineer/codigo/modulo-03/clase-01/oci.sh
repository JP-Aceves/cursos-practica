#!/usr/bin/env bash
# Lee una imagen publicada con las llamadas HTTP de la distribution-spec. Necesita curl y jq.
# Uso: bash oci.sh localhost:5001 taquilla 6.0.0
set -euo pipefail
registro="${1:-localhost:5001}" repo="${2:-taquilla}" etiqueta="${3:-6.0.0}"
indice='application/vnd.oci.image.index.v1+json'
manifiesto='application/vnd.oci.image.manifest.v1+json'

curl -si "$registro/v2/" | head -3
curl -s "$registro/v2/_catalog"; echo
digest="$(curl -sI -H "Accept: $indice" "$registro/v2/$repo/manifests/$etiqueta" \
  | tr -d '\r' | awk -F': ' 'tolower($1)=="docker-content-digest" {print $2}')"
# Una línea por manifiesto: 12 cifras del digest, plataforma y qué es (una imagen o la atestación de una).
curl -s -H "Accept: $indice" "$registro/v2/$repo/manifests/$digest" | jq -r '.mediaType, (.manifests[]
  | "\(.digest[7:19])  \(.platform.os)/\(.platform.architecture)  "
    + (if .annotations["vnd.docker.reference.type"] == "attestation-manifest"
       then "atestación de " + .annotations["vnd.docker.reference.digest"][7:19] else "imagen" end))'
arm="$(curl -s -H "Accept: $indice" "$registro/v2/$repo/manifests/$digest" \
  | jq -r '.manifests[] | select(.platform.os == "linux" and .platform.architecture == "arm64") | .digest')"
m="$(curl -s -H "Accept: $manifiesto" "$registro/v2/$repo/manifests/$arm")"
echo "$m" | jq -c '{mediaType, config: .config.mediaType, capas: (.layers | length),
  mayor_capa_MB: ((.layers | map(.size) | max) / 1000000 | floor)}'
curl -s "$registro/v2/$repo/blobs/$(echo "$m" | jq -r .config.digest)" \
  | jq -c '{architecture, os, User: .config.User, Entrypoint: .config.Entrypoint, Cmd: .config.Cmd}'
# Qué lleva dentro una atestación: un SBOM (SPDX) y una procedencia (SLSA).
att="$(curl -s -H "Accept: $indice" "$registro/v2/$repo/manifests/$digest" \
  | jq -r '[.manifests[] | select(.annotations["vnd.docker.reference.type"] == "attestation-manifest")][0].digest')"
curl -s -H "Accept: $manifiesto" "$registro/v2/$repo/manifests/$att" \
  | jq -r '.layers[] | .annotations["in-toto.io/predicate-type"]'
