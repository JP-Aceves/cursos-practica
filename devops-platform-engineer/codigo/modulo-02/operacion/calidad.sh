#!/usr/bin/env bash
# calidad: ShellCheck sobre cada script y, después, las pruebas.
# Sale con 0 solo si todo pasa. Un pipeline lo llama tal cual.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1
# Sin locale UTF-8, ShellCheck se detiene en el primer acento.
export LC_ALL=C.UTF-8

revisar() {
  local -a scripts
  mapfile -d '' -t scripts < <(
    find . -name '*.sh' -not -path './node_modules/*' -print0 | sort -z
  )
  echo "calidad: ShellCheck sobre ${#scripts[@]} ficheros"
  shellcheck -x "${scripts[@]}"
}

probar() {
  local prueba fallos=0
  for prueba in pruebas/*.prueba.sh; do
    echo "calidad: $prueba"
    bash "$prueba" || fallos=$((fallos + 1))
  done
  return "$((fallos > 0))"
}

main() {
  local estado=0
  revisar || estado=1
  probar || estado=1
  if ((estado)); then
    echo "calidad: FALLA" >&2
  else
    echo "calidad: todo en orden"
  fi
  return "$estado"
}

main "$@"
