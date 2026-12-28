#!/usr/bin/env bash
# Prepara una carpeta con tres logs de distinta edad y ejecuta rotar-logs de varias maneras.
set -u
d=$(mktemp -d)
touch -d '10 days ago' "$d/viejo.log" "$d/-r.log"
touch -d '10 days ago' "$d/con espacio.log"
touch "$d/reciente.log"
run() { echo "\$ rotar-logs.sh $*"; ../operacion/rotar-logs.sh "$@"; echo "código: $?"; echo; }
run
run -x "$d"
run -d
run -d abc "$d"
run /no/existe
run -n "$d"
run "$d"
ls "$d"
run -h
