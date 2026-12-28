#!/usr/bin/env bash
# Solo para esta máquina de trabajo: clona taquilla-config, copia encima la carpeta config/ y sube un commit.
# El alumno hace lo mismo a mano, con git add, git commit y git push en su clon.
# Uso: subir-cambio.sh <servidor git://...> "<mensaje>"
set -euo pipefail
servidor="${1:?servidor}"
mensaje="${2:?mensaje}"
rama="${RAMA:-main}"
trabajo="$(mktemp -d)"
git clone -q "$servidor" "$trabajo"
rsync -a --delete --exclude .git "$(dirname "$0")/../config/" "$trabajo/"
cd "$trabajo"
git add -A
git -c user.name="${GIT_AUTOR:-Alumno}" -c user.email="${GIT_CORREO:-alumno@example.com}" commit -q -m "$mensaje"
git push -q origin "$rama"
git log --oneline | head -3
