#!/usr/bin/env bash
# fuera.sh <contenedor del nodo>: conecta el clúster local con los servicios de compose
set -euo pipefail
nodo=${1:?nombre del contenedor del nodo, por ejemplo kind-control-plane}
docker network connect compas_default "$nodo" 2>/dev/null || true
ip() { docker inspect -f '{{(index .NetworkSettings.Networks "compas_default").IPAddress}}' "compas-$1-1"; }
source .env
kubectl create namespace compas --dry-run=client -o yaml | kubectl apply -f -
kubectl -n compas create secret generic almacen --from-literal=usuario=compas \
  --from-literal=clave="$S3_CLAVE" --dry-run=client -o yaml | kubectl apply -f -
sed "s/ALMACEN_IP/$(ip almacen)/; s/MLFLOW_IP/$(ip mlflow)/" "$(dirname "$0")/fuera.yaml" |
  kubectl -n compas apply -f -
