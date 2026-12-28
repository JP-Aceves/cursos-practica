#!/usr/bin/env bash
# nueva-revision: lee una definición de tarea (JSON de describe-task-definition, por la entrada
# estándar) y escribe, por la salida estándar, la que acepta register-task-definition con otra imagen.
# Uso: aws ecs describe-task-definition --task-definition familia --query taskDefinition \
#        | nueva-revision.sh -c api -i repositorio@sha256:...
# Se queda solo con los campos que register-task-definition admite (lista de su esqueleto de entrada):
# los demás los pone ECS (taskDefinitionArn, revision, status, registeredAt…) y la orden los rechazaría.
set -euo pipefail

uso() {
  echo "uso: ${0##*/} -c contenedor -i imagen < definicion.json" >&2
  echo "  -c contenedor  nombre del contenedor cuya imagen cambia (api)" >&2
  echo "  -i imagen      imagen nueva, por digest: repositorio@sha256:..." >&2
}

main() {
  local contenedor="" imagen="" opcion
  while getopts ':c:i:h' opcion; do
    case "$opcion" in
      c) contenedor=$OPTARG ;;
      i) imagen=$OPTARG ;;
      h) uso; return 0 ;;
      *) uso; return 2 ;;
    esac
  done
  if [[ -z "$contenedor" || -z "$imagen" ]]; then
    uso
    return 2
  fi
  if [[ ! "$imagen" =~ @sha256:[0-9a-f]{64}$ ]]; then
    echo "${0##*/}: la imagen debe ir por digest (repositorio@sha256:...), no por etiqueta" >&2
    return 2
  fi

  jq --arg c "$contenedor" --arg i "$imagen" '
    ["family","taskRoleArn","executionRoleArn","networkMode","containerDefinitions","volumes",
     "placementConstraints","requiresCompatibilities","cpu","memory","tags","pidMode","ipcMode",
     "proxyConfiguration","inferenceAccelerators","ephemeralStorage","runtimePlatform",
     "enableFaultInjection","trustedExecutionConfiguration"] as $admitidos
    | with_entries(select(.key as $k | $admitidos | index($k)))
    | if any(.containerDefinitions[]; .name == $c) then . else error("no hay un contenedor llamado \($c)") end
    | .containerDefinitions |= map(if .name == $c then .image = $i else . end)'
}

main "$@"
