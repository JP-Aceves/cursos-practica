#!/usr/bin/env bash
# comparar: ejecuta salud.sh y salud.py contra los mismos servicios y compara lo que dicen,
# sin la hora, los milisegundos ni el texto de un error (que cada herramienta redacta a su manera).
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1
normal='del(.ts, .ms) | if .ok then . else del(.detalle) end'

./salud.sh >/tmp/bash.jsonl 2>/dev/null;       codigo_bash=$?
python3 salud.py >/tmp/python.jsonl 2>/dev/null; codigo_py=$?
echo "códigos: bash=$codigo_bash python=$codigo_py"
if diff <(jq -c "$normal" /tmp/bash.jsonl) <(jq -c "$normal" /tmp/python.jsonl); then
  echo "las dos dicen lo mismo"
fi
