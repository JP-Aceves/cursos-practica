#!/usr/bin/env bash
# Escanea una imagen local con Trivy en un contenedor. Uso: ./07-trivy.sh <imagen> [opciones de trivy]
set -euo pipefail
imagen=$1; shift
mkdir -p "${TMPDIR:-/tmp}/trivy-cache"
docker run --rm \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v "${TMPDIR:-/tmp}/trivy-cache":/root/.cache/ \
  aquasec/trivy:0.76.2 image --scanners vuln "$@" "$imagen"
