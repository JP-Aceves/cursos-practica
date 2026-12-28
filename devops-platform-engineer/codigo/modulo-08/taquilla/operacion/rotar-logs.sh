#!/usr/bin/env bash
# rotar-logs: comprime los .log de DIR con más de DIAS días.
# Salida normal: el recuento. Salida de error: los diagnósticos.
# Códigos: 0 bien, 1 fallo al ejecutar, 2 mal uso.
set -euo pipefail
readonly PROG="${0##*/}"

log() {
  printf '%s %s: %s\n' "$(date -u +%FT%TZ)" "$PROG" "$*" >&2
}

uso() {
  cat <<EOF2
uso: $PROG [-d DIAS] [-n] DIR
  -d DIAS  edad mínima en días (por defecto 7)
  -n       no comprime: solo dice qué haría
  -h       esta ayuda
EOF2
}

main() {
  local dias=7 simular=0 opt
  while getopts ':d:nh' opt; do
    case "$opt" in
      d) dias="$OPTARG" ;;
      n) simular=1 ;;
      h) uso; exit 0 ;;
      :) log "falta el valor de -$OPTARG"; uso >&2; exit 2 ;;
      *) log "opción desconocida: -$OPTARG"; uso >&2; exit 2 ;;
    esac
  done
  shift $((OPTIND - 1))

  [[ $# -eq 1 ]] || { uso >&2; exit 2; }
  [[ "$dias" =~ ^[0-9]+$ ]] ||
    { log "DIAS debe ser un entero"; exit 2; }
  local dir="$1" n=0 f
  [[ -d "$dir" ]] ||
    { log "no existe: $dir"; exit 1; }

  while IFS= read -r -d '' f; do
    if ((simular)); then log "comprimiría: $f"; else gzip -- "$f"; fi
    n=$((n + 1))
  done < <(find "$dir" -type f -name '*.log' \
    -mtime +"$dias" -print0)
  echo "$n"
}

main "$@"
