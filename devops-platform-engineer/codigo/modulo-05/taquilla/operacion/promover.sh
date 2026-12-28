#!/usr/bin/env bash
# promover: escribe el digest de una imagen en el repositorio de configuración y sube el commit.
# La CI no toca el clúster: lo hace Argo CD cuando ve el cambio en Git.
# Uso: promover.sh <repositorio de configuración> <imagen sin digest> <digest sha256:...> [overlay]
# Variables: RAMA (main por defecto).
set -euo pipefail

repo="${1:?uso: promover.sh <repositorio> <imagen> <digest> [overlay]}"
imagen="${2:?falta la imagen, por ejemplo ghcr.io/acme/taquilla}"
digest="${3:?falta el digest}"
overlay="${4:-dev}"
rama="${RAMA:-main}"

# Un digest mal escrito acabaría como un Pod en ImagePullBackOff: se rechaza aquí.
if [[ ! "$digest" =~ ^sha256:[0-9a-f]{64}$ ]]; then
  echo "promover: digest no válido: $digest" >&2
  exit 2
fi

trabajo="$(mktemp -d)"
trap 'rm -rf "$trabajo"' EXIT

git clone --quiet --depth 1 --branch "$rama" "$repo" "$trabajo"
cd "$trabajo/apps/taquilla/overlays/$overlay"
kustomize edit set image "taquilla=$imagen@$digest"

git add kustomization.yaml
if git diff --cached --quiet; then
  echo "promover: $overlay ya usa ese digest, no hay nada que subir"
  exit 0
fi

git -c user.name="${GIT_AUTOR:-CI de Taquilla}" -c user.email="${GIT_CORREO:-ci@example.com}" \
  commit --quiet -m "taquilla ($overlay): desplegar ${digest:7:12}"
git push --quiet origin "HEAD:refs/heads/$rama"
echo "promover: $overlay -> ${digest:0:19}"
