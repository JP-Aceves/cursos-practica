#!/usr/bin/env bash
# Todo Muelle desde cero contra la nube de mentira. Unos dos minutos, y no gasta un céntimo.
set -euo pipefail
cd "$(dirname "$0")"
command -v terraform >/dev/null || { echo "Falta Terraform 1.16 o más nuevo"; exit 1; }
getent hosts 123456789012.localhost >/dev/null || { echo "Añade a /etc/hosts: 127.0.0.1 123456789012.localhost"; exit 1; }
source ./entorno.sh
# El proveedor de AWS ocupa mucho: se baja una vez y lo comparten todas las carpetas.
export TF_PLUGIN_CACHE_DIR="${TF_PLUGIN_CACHE_DIR:-$HOME/.terraform.d/plugin-cache}"
mkdir -p "$TF_PLUGIN_CACHE_DIR"
export NO_PROXY=localhost,.localhost no_proxy=localhost,.localhost
paso() { printf '\n== %s\n' "$1"; }
py() { uv run --quiet python "$@"; }

paso "Nube de mentira"
uv sync --quiet
uv run --quiet moto_server -p 5000 >/tmp/muelle-nube.log 2>&1 &
nube=$!
trap 'kill $nube 2>/dev/null || true' EXIT
for _ in $(seq 50); do curl -fs localhost:5000/moto-api/ >/dev/null && break; sleep 0.2; done
curl -fsS -X POST localhost:5000/moto-api/config -d '{"stepfunctions":{"execute_state_machine":true}}' >/dev/null

paso "Infraestructura"
for d in primero cuenta; do terraform -chdir=infra/$d init -input=false >/dev/null; terraform -chdir=infra/$d apply -auto-approve -input=false | tail -1; done
terraform -chdir=infra/muelle init -input=false >/dev/null
terraform -chdir=infra/muelle apply -auto-approve -input=false -var entorno=prod | grep 'Apply complete'


paso "Revisión de los dos planes"
for e in prod pruebas; do
  terraform -chdir=infra/muelle plan -input=false -var entorno=$e -state=/tmp/muelle-vacio.tfstate -out=/tmp/muelle-$e >/dev/null
  terraform -chdir=infra/muelle show -json /tmp/muelle-$e > /tmp/muelle-$e.json
  py revisar.py /tmp/muelle-$e.json || [ $e = pruebas ]     # pruebas tiene faltas a propósito
done

paso "Pruebas de Terraform"
terraform -chdir=infra/muelle test | tail -1
terraform -chdir=infra/azure init -input=false >/dev/null; terraform -chdir=infra/azure test | tail -1

paso "Pruebas de Python"
uv run --quiet pytest -q | tail -1

paso "Programas"
for p in politicas contraste roles barreras oidc datos cola flujo caida azure_rbac paridad factura compromisos; do echo "-- $p"; py $p.py; done
