#!/usr/bin/env bash
# Un servidor Git de laboratorio: git daemon en un contenedor de la red «kind», sin GitHub ni credenciales.
# Sirve /srv por el protocolo git:// (puerto 9418) y deja escribir (receive-pack) a cualquiera de esa red.
# Solo para este laboratorio: un servidor real exige autenticación para escribir.
# Dos direcciones para el mismo repositorio: Argo CD, desde el clúster, usa git://<prefijo>-git/...;
# tu terminal, git://localhost/... (el puerto se publica solo en 127.0.0.1).
# Uso: git-servidor.sh <prefijo> <imagen con git>
set -euo pipefail
prefijo="${1:-taquilla}"
imagen="${2:-golang:1.26}"
docker run -d --name "$prefijo-git" --network kind -p 127.0.0.1:9418:9418 -v "$prefijo-git-datos":/srv "$imagen" \
  git daemon --reuseaddr --base-path=/srv --export-all --enable=receive-pack \
  --informative-errors --verbose /srv >/dev/null
docker exec "$prefijo-git" git init --bare -b main /srv/taquilla-config.git >/dev/null
echo "desde el clúster: git://$prefijo-git/taquilla-config.git"
echo "desde tu terminal: git://localhost/taquilla-config.git"
