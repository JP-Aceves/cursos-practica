#!/usr/bin/env bash
# trap EXIT: se ejecuta salga el script por donde salga (menos SIGKILL).
set -euo pipefail
tmp=$(mktemp -d)
trap 'echo "limpio $tmp (código $?)"; rm -rf -- "${tmp:?}"' EXIT
echo "trabajo en $tmp"
touch "$tmp/datos"
case "${1:-ok}" in
  ok)    echo "termino bien" ;;
  falla) false; echo "no llego" ;;
  exit3) exit 3 ;;
  term)  kill -TERM $$; sleep 5 ;;
  kill)  kill -KILL $$ ;;
esac
