#!/usr/bin/env bash
# poner-database-url: compone DATABASE_URL con la contraseña que RDS guarda en Secrets Manager
# y la escribe en el secreto de Taquilla. El valor no pasa por Terraform ni por el estado.
# Uso: poner-database-url.sh entorno endpoint secreto-rds-arn
# Necesita la AWS CLI con sesión iniciada (aws sso login) y jq.
set -euo pipefail

uso() {
  echo "uso: ${0##*/} entorno endpoint secreto-rds-arn" >&2
  echo "  entorno         dev o prod: el secreto destino es taquilla/<entorno>/database-url" >&2
  echo "  endpoint        dirección de la base (salida base_de_datos de Terraform)" >&2
  echo "  secreto-rds-arn secreto del administrador que gestiona RDS" >&2
}

main() {
  if (($# != 3)); then
    uso
    return 2
  fi
  local entorno=$1 endpoint=$2 secreto_rds=$3 credenciales usuario clave url

  credenciales=$(aws secretsmanager get-secret-value --secret-id "$secreto_rds" --query SecretString --output text)
  usuario=$(jq -r .username <<<"$credenciales")
  # La contraseña puede llevar caracteres reservados de una URL: se codifica con jq.
  clave=$(jq -rn --argjson c "$credenciales" '$c.password | @uri')
  url="postgres://${usuario}:${clave}@${endpoint}:5432/taquilla?sslmode=require"

  aws secretsmanager put-secret-value \
    --secret-id "taquilla/${entorno}/database-url" \
    --secret-string "$url" > /dev/null
  echo "poner-database-url: escrito taquilla/${entorno}/database-url"
}

main "$@"
