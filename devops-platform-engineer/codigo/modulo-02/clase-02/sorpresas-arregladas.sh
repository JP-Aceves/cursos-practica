#!/usr/bin/env bash
# Lo mismo, escrito para que los fallos se vean.
set -euo pipefail

paso() { false || return 1; echo "no llego aquí"; }
if paso; then echo "bien"; else echo "paso() falló y el if lo sabe"; fi

version() {
  local v
  v=$(comando-que-no-existe) || { echo "sin versión" >&2; return 1; }
  echo "$v"
}
version || echo "version() devolvió $?"

i=0
i=$((i + 1))
echo "i=$i"
