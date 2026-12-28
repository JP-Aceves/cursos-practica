#!/usr/bin/env bash
# Resuelve el Service «api» desde un Pod de otro namespace («pruebas»), con la imagen de Taquilla
# (trae getent, que usa la lista de búsqueda de resolv.conf).
set -euo pipefail
IMG="$(kubectl get deployment api -n taquilla-dev -o jsonpath='{.spec.template.spec.containers[0].image}')"
kubectl get namespace pruebas >/dev/null 2>&1 || kubectl create namespace pruebas
# El script de dentro va entre comillas simples: lo expande el shell del Pod, no este.
# shellcheck disable=SC2016
kubectl run dns -n pruebas --rm -i --restart=Never --image="$IMG" --command -- sh -c '
  cat /etc/resolv.conf
  for n in api api.taquilla-dev api.taquilla-dev.svc.cluster.local api-pods.taquilla-dev; do
    echo "--- $n"; getent hosts "$n" || echo "no resuelve"
  done'
