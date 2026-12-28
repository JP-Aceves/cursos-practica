#!/usr/bin/env bash
# De una carpeta vacía a la lista de Olga y el servicio vigilado.
set -euo pipefail
cd "$(dirname "$0")"

paso() { printf '\n%3ds  %s\n' "$SECONDS" "$1"; }
esperar() { # dirección, segundos
  for _ in $(seq "$2"); do curl -sf "$1" >/dev/null && return; sleep 1; done
  echo "no contesta: $1" >&2; exit 1
}
C="docker compose -f compose.yaml -f compose.vigilancia.yaml"

[ -f .env ] || cp .env.ejemplo .env
set -a; . ./.env; set +a
export COMPAS_S3=http://localhost:9000 AWS_ACCESS_KEY_ID=compas
export AWS_SECRET_ACCESS_KEY=$S3_CLAVE AWS_DEFAULT_REGION=us-east-1
export MLFLOW_TRACKING_URI=http://localhost:5000 COMPAS_PUSH=localhost:9091
export COMPAS_VERSION=${COMPAS_VERSION:-desde-cero}
export MLFLOW_DISABLE_AGENT_HINT=1 MLFLOW_DISABLE_TELEMETRY=true

paso "Entorno y pruebas"
uv sync --locked --all-extras --quiet
uv run pytest -q

paso "Almacén, registro y buzón"
$C up -d --build almacen base mlflow pushgateway
esperar http://localhost:5000/health 90

paso "Fotos hasta el 28 de septiembre"
export COMPAS_HOY=2026-09-28
uv run python -m compas.generar --hasta "$COMPAS_HOY"
uv run python -m compas.subir

paso "Entrenar con el 31 de agosto, pasar la puerta y poner a trabajar"
COMPAS_HOY=2026-08-31 uv run python -m compas.preparar
COMPAS_HOY=2026-08-31 uv run python -m compas.registro
V=$(cat salida/version.txt)
COMPAS_HOY=2026-08-31 uv run python -m compas.puerta "$V"
uv run python -m compas.promocion subir "$V"

paso "La lista de Olga y el informe de datos"
uv run python -m compas.lista
uv run python -m compas.deriva

paso "Servicio y vigilancia"
docker build -q -f docker/servir.Dockerfile -t compas-servir:local .
$C up -d
esperar http://localhost:8002/listo 60
uv run python carga.py http://localhost:8002 2 5
make -s avisos

paso "Listo. MLflow en :5000, Prometheus en :9090, Grafana en :3000"
