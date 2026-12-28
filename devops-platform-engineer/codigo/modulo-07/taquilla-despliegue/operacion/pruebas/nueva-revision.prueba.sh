#!/usr/bin/env bash
# Prueba de nueva-revision.sh con una definición escrita para la prueba (no es una salida de AWS).
# shellcheck disable=SC2329 # las funciones se llaman desde comprobar
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
nuevo=111122223333.dkr.ecr.eu-west-1.amazonaws.com/taquilla-dev/api@sha256:2222222222222222222222222222222222222222222222222222222222222222
fallos=0
comprobar() { # descripción, orden que debe salir con 0
  local d=$1
  shift
  if "$@"; then echo "ok   $d"; else echo "FALLA $d"; fallos=1; fi
}
imagen_es() { [[ $(jq -r '.containerDefinitions[0].image' <<<"$salida") == "$1" ]]; }
sin_campos_de_ecs() { [[ $(jq 'has("revision") or has("status") or has("taskDefinitionArn") or has("registeredAt")' <<<"$salida") == false ]]; }
familia_es() { [[ $(jq -r '.family' <<<"$salida") == "$1" ]]; }
falla() { ! ./nueva-revision.sh "$@" < pruebas/definicion.json 2>/dev/null; }

salida=$(./nueva-revision.sh -c api -i "$nuevo" < pruebas/definicion.json)
comprobar "cambia la imagen del contenedor" imagen_es "$nuevo"
comprobar "quita los campos que pone ECS" sin_campos_de_ecs
comprobar "conserva la familia" familia_es plataforma-dev-taquilla
comprobar "rechaza una etiqueta" falla -c api -i repo:latest
comprobar "rechaza un contenedor que no existe" falla -c otro -i "$nuevo"
exit "$fallos"
