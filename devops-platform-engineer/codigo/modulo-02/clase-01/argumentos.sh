#!/usr/bin/env bash
# "$@" frente a $* y a $@ sin comillas, y por qué ./* es más seguro que *.
args() { printf '<%s>\n' "$@"; }
reenviar() {
  echo "--- \"\$@\"";  args "$@"
  echo "--- \"\$*\"";  args "$*"
  echo "--- \$@ sin comillas"; args $@
  echo "--- \$# = $#"
}
reenviar "uno dos" tres

echo "--- ls * con un fichero llamado -r.log"
cd "$(mktemp -d)" || exit 1
touch -- -r.log b.log
ls *
echo "código: $?"
echo "--- ls ./*"
ls ./*
