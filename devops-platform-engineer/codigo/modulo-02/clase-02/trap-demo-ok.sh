#!/usr/bin/env bash
# Versión con las tres señales atendidas: limpia y sale con el código de la señal.
set -euo pipefail
tmp=$(mktemp -d)
limpiar() { rm -rf -- "${tmp:?}"; echo "limpio $tmp"; }
trap limpiar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
echo "trabajo en $tmp"
sleep 30 &
wait $!
