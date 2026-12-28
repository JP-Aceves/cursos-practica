#!/usr/bin/env bash
# Muestra qué recibe un programa: un argumento por línea, entre < >.
args() { printf '<%s>\n' "$@"; }

dir="mis fotos"
echo "--- sin comillas"; args $dir
echo "--- con comillas"; args "$dir"

echo "--- comodín que no casa y comodín que casa"
args *.nada
touch a.log b.log
args *.log

echo "--- llaves antes que variables"
n=3
args {1..3}
args {1..$n}

echo "--- comillas simples y dobles"
args '$dir' "$dir" "$(echo hola mundo)" $(echo hola mundo)
