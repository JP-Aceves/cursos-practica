#!/usr/bin/env bash
# Instala metrics-server (kind no lo trae). Los kubelets de kind tienen un certificado que
# metrics-server no valida, así que se añade --kubelet-insecure-tls: solo para un clúster local.
set -euo pipefail
VERSION="${VERSION:-v0.9.1}"
kubectl apply -f "https://github.com/kubernetes-sigs/metrics-server/releases/download/$VERSION/components.yaml"
kubectl patch -n kube-system deployment metrics-server --type=json \
  -p '[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'
kubectl rollout status -n kube-system deployment/metrics-server --timeout=180s
