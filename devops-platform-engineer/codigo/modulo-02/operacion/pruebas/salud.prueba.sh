#!/usr/bin/env bash
# Pruebas de salud.sh que no necesitan servicios: configuración mala, puerto cerrado y formato de la línea.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
# shellcheck source=pruebas/ayuda.sh
source pruebas/ayuda.sh

d=$(mktemp -d)
trap 'rm -rf -- "${d:?}"' EXIT

./salud.sh -x >/dev/null 2>&1
comprobar "opción desconocida sale con 2" 2 $?
./salud.sh sobra >/dev/null 2>&1
comprobar "argumento de sobra sale con 2" 2 $?
./salud.sh -f "$d/no-hay.json" >/dev/null 2>&1
comprobar "JSON inexistente sale con 2" 2 $?
echo '{"a": 1}' >"$d/objeto.json"
./salud.sh -f "$d/objeto.json" >/dev/null 2>&1
comprobar "JSON que no es lista sale con 2" 2 $?

echo '[{"nombre": "cerrado", "url": "tcp://127.0.0.1:1", "timeout": 1}]' >"$d/cerrado.json"
salida=$(./salud.sh -f "$d/cerrado.json" 2>/dev/null); codigo=$?
comprobar "un puerto cerrado sale con 1" 1 "$codigo"
comprobar "la línea es JSON con ok=false" false "$(jq -r .ok <<<"$salida")"
comprobar "la línea nombra el servicio" cerrado "$(jq -r .servicio <<<"$salida")"

echo '[{"nombre": "raro", "url": "ftp://x", "timeout": 1}]' >"$d/raro.json"
./salud.sh -f "$d/raro.json" >/dev/null 2>&1
comprobar "un esquema desconocido sale con 1" 1 $?

echo '[]' >"$d/vacio.json"
./salud.sh -f "$d/vacio.json" >/dev/null 2>&1
comprobar "una lista vacía sale con 0" 0 $?

./salud.sh -f "$d/cerrado.json" -o "$d/ultimo.jsonl" >/dev/null 2>&1
comprobar "-o deja el fichero final" 1 "$(find "$d" -name 'ultimo.jsonl' | wc -l)"
comprobar "-o no deja temporales" 0 "$(find "$d" -name 'ultimo.jsonl.*' | wc -l)"

terminar
