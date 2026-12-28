#!/usr/bin/env bash
# La tercera vuelta atrás: se deshace en Git el commit que puso la versión mala, y Argo CD reconcilia el clúster.
# Uso: revertir-en-git.sh git://localhost/taquilla-config.git
set -euo pipefail
repo="${1:?uso: revertir-en-git.sh git://servidor/taquilla-config.git}"
rama="${RAMA:-main}"
trabajo="$(mktemp -d)"
git clone --quiet "$repo" "$trabajo"
cd "$trabajo"
git log --oneline -3
git -c user.name="${GIT_AUTOR:-Alumno}" -c user.email="${GIT_CORREO:-alumno@example.com}" revert --no-edit HEAD
git push --quiet origin "$rama"
git log --oneline -3
