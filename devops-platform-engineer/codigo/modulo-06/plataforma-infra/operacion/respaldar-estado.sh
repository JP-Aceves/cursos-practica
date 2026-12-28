#!/usr/bin/env bash
# respaldar-estado: guarda una copia del estado remoto antes de tocarlo.
# Uso: respaldar-estado.sh [-d destino] carpeta-de-la-raiz
# La copia lleva secretos en texto plano: se crea con permisos 0600 y no se sube a Git.
set -euo pipefail

uso() {
  echo "uso: ${0##*/} [-d destino] carpeta-de-la-raiz" >&2
  echo "  -d destino  carpeta donde dejar la copia (por defecto ./respaldos)" >&2
}

main() {
  local destino=respaldos opcion
  while getopts ':d:h' opcion; do
    case "$opcion" in
      d) destino=$OPTARG ;;
      h) uso; return 0 ;;
      *) uso; return 2 ;;
    esac
  done
  shift $((OPTIND - 1))
  if (($# != 1)); then
    uso
    return 2
  fi
  local raiz=$1 fichero
  [[ -d "$raiz" ]] || { echo "no existe la carpeta $raiz" >&2; return 1; }
  umask 077
  mkdir -p -- "$destino"
  fichero="$destino/estado-$(date +%Y%m%d-%H%M%S).json"
  terraform -chdir="$raiz" state pull > "$fichero"
  # Un estado vacío o roto no es una copia: se avisa y no se deja.
  if ! jq -e '.version and (.resources | type == "array")' "$fichero" > /dev/null; then
    rm -f -- "$fichero"
    echo "el estado que devolvió terraform no es válido" >&2
    return 1
  fi
  echo "$fichero"
}

main "$@"
