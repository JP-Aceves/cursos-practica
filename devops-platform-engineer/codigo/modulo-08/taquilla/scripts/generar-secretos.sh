#!/usr/bin/env bash
# Genera la clave de PostgreSQL una sola vez y la deja en dos ficheros de secretos/, y deja vacío
# secretos/correo_token (el token del servicio de correo por HTTP; se rellena a mano si se usa CORREO_URL).
# La carpeta queda en 700 (solo entra tu usuario) y los ficheros en 644: en Linux, Compose los monta con
# su dueño y su modo, y el usuario node (UID 1000) del contenedor tiene que poder leerlos.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p -m 700 secretos
umask 022
[ -e secretos/correo_token ] || : > secretos/correo_token
# Contraseña del administrador de Grafana (solo la pila de observabilidad la lee)
[ -e secretos/grafana_admin ] || printf '%s' "$(openssl rand -hex 12)" > secretos/grafana_admin
if [ -e secretos/db_password ]; then echo "secretos/ ya existe: no se toca"; exit 0; fi
clave=$(openssl rand -hex 16)
printf '%s' "$clave" > secretos/db_password
printf 'postgres://postgres:%s@db:5432/taquilla' "$clave" > secretos/database_url
echo "secretos/ creada"
