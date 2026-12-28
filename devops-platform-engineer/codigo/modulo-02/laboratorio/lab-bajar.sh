#!/usr/bin/env bash
# lab-bajar: para y borra los contenedores del laboratorio. Uso: PREFIJO=dv-m02 ./lab-bajar.sh
set -euo pipefail
readonly P="${PREFIJO:-taquilla}"
for c in api redis-datos redis-cache pg lab; do
  docker rm -f -v "$P-$c" >/dev/null 2>&1 || true
done
