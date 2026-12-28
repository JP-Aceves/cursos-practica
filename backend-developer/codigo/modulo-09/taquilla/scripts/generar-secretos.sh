#!/usr/bin/env bash
# Genera la clave de PostgreSQL una sola vez y la deja en dos ficheros de secretos/.
# La carpeta queda en 700 (solo entra tu usuario) y los ficheros en 644: en Linux, Compose los monta con
# su dueño y su modo, y el usuario node (UID 1000) del contenedor tiene que poder leerlos.
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -e secretos/db_password ]; then echo "secretos/ ya existe: no se toca"; exit 0; fi
mkdir -p -m 700 secretos
umask 022
clave=$(openssl rand -hex 16)
printf '%s' "$clave" > secretos/db_password
printf 'postgres://postgres:%s@db:5432/taquilla' "$clave" > secretos/database_url
echo "secretos/ creada"
