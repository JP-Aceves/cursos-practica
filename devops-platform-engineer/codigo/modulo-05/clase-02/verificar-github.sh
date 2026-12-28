#!/usr/bin/env bash
# Marco: no se ejecuta aquí (no hay repositorio en GitHub). Verifica la procedencia de una imagen que publicó ci.yml.
# Hace falta la CLI de GitHub (gh) y haber iniciado sesión en ghcr.io (docker login ghcr.io).
# Uso: verificar-github.sh <organización> <digest sha256:...>
set -euo pipefail
org="${1:?uso: verificar-github.sh <organización> <digest>}"
digest="${2:?falta el digest}"

# --owner dice dónde buscar la atestación y quién tiene que haberla firmado;
# --signer-workflow exige además que la firmara ese workflow y no otro del repositorio.
gh attestation verify "oci://ghcr.io/$org/taquilla@$digest" \
  --owner "$org" \
  --signer-workflow "$org/taquilla/.github/workflows/ci.yml"
