#!/usr/bin/env bash
# Tres sorpresas de set -e. Predice cada salida antes de ejecutarlo.
set -e
paso() { false; echo "sigo dentro de paso()"; }
if paso; then echo "el if cree que paso() fue bien"; fi

version() {
  local v=$(comando-que-no-existe)
  echo "version='$v'"
}
version

i=0
((i++))
echo "esta línea no se imprime"
