#!/usr/bin/env bash
# Prueba de promover.sh: un digest mal escrito se rechaza antes de clonar nada.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
# shellcheck source=pruebas/ayuda.sh
source pruebas/ayuda.sh

salida="$(bash promover.sh git://no-existe/repo ghcr.io/acme/taquilla sha256:corto dev 2>&1)"
codigo=$?
comprobar "un digest corto sale con 2" 2 "$codigo"
comprobar "el mensaje nombra el digest" "promover: digest no válido: sha256:corto" "$salida"

bash promover.sh >/dev/null 2>&1
comprobar "sin argumentos sale con error" 1 "$?"

terminar
