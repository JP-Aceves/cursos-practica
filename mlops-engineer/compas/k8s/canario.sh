#!/usr/bin/env bash
# canario.sh <versión>: una copia con el modelo nuevo al lado de las de siempre
# canario.sh fuera: la quita
set -euo pipefail
k="kubectl -n compas"
if [ "$1" = fuera ]; then exec $k delete deployment compas-canario; fi
$k get deployment compas -o json | jq --arg m "models:/compas-bajas/$1" '
  {apiVersion, kind, spec, metadata: {name: "compas-canario", labels: {app: "compas"}}}
  | .spec.replicas = 1
  | .spec.selector.matchLabels.via = "canario"
  | .spec.template.metadata.labels.via = "canario"
  | (.spec.template.spec.containers[0].env[] | select(.name == "COMPAS_MODELO")).value = $m
' | $k apply -f -
$k rollout status deployment/compas-canario --timeout=90s
