#!/usr/bin/env bash
# salud: comprueba los servicios de Taquilla que lista un JSON.
# Escribe una línea JSON por cada servicio.
# Contrato: las líneas van a la salida normal; los diagnósticos, a la de error.
# Sale con 0 si todo responde, 1 si algo falla y 2 si se usa mal o el JSON no vale.
set -euo pipefail
readonly PROG="${0##*/}"
DETALLE=""
TMP=""

log() { printf '%s %s: %s\n' "$(date -u +%FT%TZ)" "$PROG" "$*" >&2; }

limpiar() { if [[ -n "$TMP" ]]; then rm -f -- "$TMP"; fi; }

uso() {
  cat <<EOF2
uso: $PROG [-f SERVICIOS.json] [-o ULTIMO.jsonl]
  -f  lista de servicios (por defecto servicios.json junto al script)
  -o  guarda además las líneas en este fichero, de golpe
  -h  esta ayuda
EOF2
}

# Cada comprobación devuelve 0 o 1 y deja en DETALLE lo que vio.
comprobar_http() {
  local url="$1" espera="$2" esperado="$3" cuerpo
  if ! cuerpo=$(curl -fsS --max-time "$espera" "$url" 2>&1); then
    DETALLE="$cuerpo"
    return 1
  fi
  if [[ -n "$esperado" ]]; then
    jq -e --arg v "$esperado" '.estado == $v' <<<"$cuerpo" \
      >/dev/null 2>&1 ||
      { DETALLE="el cuerpo no dice estado=$esperado"; return 1; }
  fi
  DETALLE="respondió"
  return 0
}

# Abre una conexión TCP y, si hay orden, la envía y devuelve la primera línea.
conversar() {
  local destino="$1" orden="$2" linea
  exec 3<>"/dev/tcp/${destino%:*}/${destino##*:}" || return 1
  if [[ -n "$orden" ]]; then
    printf '%s\r\n' "$orden" >&3
    read -r linea <&3 || return 1
    printf '%s' "${linea%$'\r'}"
  fi
}
export -f conversar

# timeout corta si el destino no contesta; la función corre en un bash hijo.
con_plazo() {
  timeout "$2" bash -c 'conversar "$@"' _ "$1" "$3" 2>/dev/null
}

comprobar_tcp() {
  if con_plazo "$1" "$2" "" >/dev/null; then
    DETALLE="puerto abierto"
    return 0
  fi
  DETALLE="sin conexión (plazo $2 s)"
  return 1
}

comprobar_redis() {
  local respuesta
  if ! respuesta=$(con_plazo "$1" "$2" "PING"); then
    DETALLE="sin respuesta a PING (plazo $2 s)"
    return 1
  fi
  if [[ "$respuesta" != "+PONG" ]]; then
    DETALLE="respondió '$respuesta' a PING"
    return 1
  fi
  DETALLE="PONG"
  return 0
}

comprobar() {
  local url="$1" espera="$2" esperado="$3"
  case "${url%%://*}" in
    http | https) comprobar_http "$url" "$espera" "$esperado" ;;
    tcp) comprobar_tcp "${url#*://}" "$espera" ;;
    redis) comprobar_redis "${url#*://}" "$espera" ;;
    *) DETALLE="esquema desconocido"; return 1 ;;
  esac
}

linea_json() {
  jq -nc --arg ts "$(date -u +%FT%TZ)" --arg servicio "$1" \
    --argjson ok "$2" --argjson ms "$3" --arg detalle "$DETALLE" \
    '{ts: $ts, servicio: $servicio, ok: $ok,
      ms: $ms, detalle: $detalle}'
}

main() {
  local archivo="${0%/*}/servicios.json" ultimo="" opt
  while getopts ':f:o:h' opt; do
    case "$opt" in
      f) archivo="$OPTARG" ;;
      o) ultimo="$OPTARG" ;;
      h) uso; exit 0 ;;
      :) log "falta el valor de -$OPTARG"; uso >&2; exit 2 ;;
      *) log "opción desconocida: -$OPTARG"; uso >&2; exit 2 ;;
    esac
  done
  shift $((OPTIND - 1))
  [[ $# -eq 0 ]] || { uso >&2; exit 2; }
  [[ -r "$archivo" ]] || { log "no puedo leer $archivo"; exit 2; }
  jq -e 'type == "array" and all(.[]; has("nombre") and has("url"))' \
    "$archivo" >/dev/null 2>&1 ||
    { log "$archivo: no es una lista con nombre y url"; exit 2; }

  local nombre url espera esperado inicio fin ok linea fallos=0
  if [[ -n "$ultimo" ]]; then
    TMP=$(mktemp "$ultimo.XXXXXX")
    trap limpiar EXIT
  fi

  while IFS=$'\t' read -r nombre url espera esperado; do
    inicio="${EPOCHREALTIME/[.,]/}"
    if comprobar "$url" "$espera" "$esperado"; then
      ok=true
    else
      ok=false
      fallos=$((fallos + 1))
    fi
    fin="${EPOCHREALTIME/[.,]/}"
    linea=$(linea_json "$nombre" "$ok" "$(((fin - inicio) / 1000))")
    echo "$linea"
    if [[ -n "$TMP" ]]; then echo "$linea" >>"$TMP"; fi
  done < <(jq -r '.[] |
    [.nombre, .url, (.timeout // 3), (.estado // "")] | @tsv' \
    "$archivo")

  if [[ -n "$TMP" ]]; then
    chmod 0644 -- "$TMP"
    mv -- "$TMP" "$ultimo"
    TMP=""
  fi
  if ((fallos > 0)); then return 1; fi
}

main "$@"
