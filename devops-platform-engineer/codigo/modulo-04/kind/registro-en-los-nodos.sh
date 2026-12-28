#!/usr/bin/env bash
# Enseña a containerd, en cada nodo, que localhost:5001 es el registro del módulo 03 (por HTTP, dentro
# de la red «kind»). Así los manifiestos usan la misma referencia que dejó el módulo 03 en digest.txt.
# Antes: docker network connect kind taquilla-registro
# Uso: kind/registro-en-los-nodos.sh [clúster] [contenedor del registro]
set -euo pipefail
cluster="${1:-taquilla}"
registro="${2:-taquilla-registro}"
for nodo in $(kind get nodes --name "$cluster"); do
  docker exec "$nodo" mkdir -p /etc/containerd/certs.d/localhost:5001
  docker exec -i "$nodo" tee /etc/containerd/certs.d/localhost:5001/hosts.toml >/dev/null <<TOML
server = "http://$registro:5000"

[host."http://$registro:5000"]
  capabilities = ["pull", "resolve"]
TOML
  echo "$nodo: configurado"
done
