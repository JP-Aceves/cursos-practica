#!/usr/bin/env bash
# Migrar nada más arrancar la base, sin esperar y esperando a que esté sana.
# Desde la carpeta de Taquilla: experimentos/43-orden-de-arranque.sh (borra los datos del proyecto Compose)
set -uo pipefail
ahora() { perl -MTime::HiRes=time -e 'printf "%.2f", time'; }
docker compose down -v > /dev/null 2>&1
echo "== sin esperar: --no-deps, justo después de arrancar la base"
docker compose up -d db > /dev/null 2>&1
docker compose run --rm --no-deps api node scripts/migrar.ts 2>&1 | grep -E 'Error|aplicada|nada' | head -3
echo "== esperando: depends_on con service_healthy"
inicio=$(ahora)
docker compose run --rm api node scripts/migrar.ts 2>&1 | grep -E 'Error|aplicada|nada' | head -7
echo "tardó $(echo "$(ahora) - $inicio" | bc) s"
