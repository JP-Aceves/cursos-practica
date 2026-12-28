#!/usr/bin/env bash
# Crea el Secret «taquilla-secretos» con la clave de PostgreSQL y la URL que usa Taquilla.
# La clave se genera aquí y no se guarda en ningún fichero del repositorio.
# Uso: crear-secretos.sh [namespace]
set -euo pipefail
ns="${1:-taquilla-dev}"
clave="$(openssl rand -hex 16)"
kubectl create secret generic taquilla-secretos -n "$ns" \
  --from-literal=db_password="$clave" \
  --from-literal=database_url="postgres://postgres:$clave@postgres:5432/taquilla"
