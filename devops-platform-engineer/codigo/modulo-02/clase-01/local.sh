#!/usr/bin/env bash
# Una variable «local» no es privada: la ven las funciones a las que llama (ámbito dinámico).
x="global"
hijo() { echo "hijo ve x=$x"; x="tocada por hijo"; }
padre() { local x="local de padre"; hijo; echo "padre ve x=$x"; }
padre
echo "fuera, x=$x"

contar() { local n=0 f; for f in "$@"; do n=$((n + 1)); done; echo "$n"; }
echo "contar devuelve el valor por la salida: $(contar a b c)"
