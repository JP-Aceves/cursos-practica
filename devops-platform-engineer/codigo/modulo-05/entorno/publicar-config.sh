#!/usr/bin/env bash
# Crea el repositorio taquilla-config a partir de la carpeta config/ y lo sube al servidor Git del laboratorio.
# Uso, desde tu terminal: publicar-config.sh git://localhost/taquilla-config.git
set -euo pipefail
servidor="${1:?uso: publicar-config.sh git://servidor/taquilla-config.git}"
rama="${RAMA:-main}"
trabajo="$(mktemp -d)"
cp -r "$(dirname "$0")/../config/." "$trabajo"
cd "$trabajo"
git init -q -b "$rama"
git add -A
git -c user.name="${GIT_AUTOR:-Alumno}" -c user.email="${GIT_CORREO:-alumno@example.com}" \
  commit -q -m "Taquilla: estado deseado inicial (6.1.0)"
git remote add origin "$servidor"
git push -q origin "$rama"
git ls-remote origin
