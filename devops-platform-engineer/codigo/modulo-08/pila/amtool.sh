#!/usr/bin/env bash
# amtool de la misma versión que Alertmanager: ./amtool.sh check-config alertmanager/alertmanager.yml
set -euo pipefail
cd "$(dirname "$0")"
exec docker run --rm -v "$PWD":/p -w /p --entrypoint amtool prom/alertmanager:v0.35.0 "$@"
