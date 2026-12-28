#!/usr/bin/env bash
# bash -x enseña cada orden ya expandida; PS4 le añade fichero y línea.
PS4='+ ${BASH_SOURCE##*/}:${LINENO}: '
set -x
dir="mis fotos"
for f in "$dir" "otra"; do echo "$f"; done
