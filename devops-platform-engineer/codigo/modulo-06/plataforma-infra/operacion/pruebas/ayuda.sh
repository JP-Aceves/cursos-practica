# shellcheck shell=bash
# ayuda.sh: aserciones mínimas. Cada prueba lo carga con source.
FALLOS=0

comprobar() { # descripción, esperado, obtenido
  if [[ "$2" == "$3" ]]; then
    echo "  ok     $1"
  else
    echo "  FALLA  $1: esperaba '$2' y salió '$3'"
    FALLOS=$((FALLOS + 1))
  fi
}

terminar() { exit "$((FALLOS > 0))"; }
