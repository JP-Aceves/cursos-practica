#!/usr/bin/env bash
# Resume lo que Trivy encuentra en cada arquitectura del registro y el código de salida de cada puerta.
# Uso: PREFIJO=taquilla bash trivy.sh sha256:<digest>   (necesita jq)
set -uo pipefail
PREFIJO="${PREFIJO:-taquilla}"
D="${1:?uso: trivy.sh sha256:...}"
trivy() { docker run --rm --network "container:$PREFIJO-registro" -v "$PREFIJO-trivy-cache":/root/.cache \
  aquasec/trivy:0.76.2 image --quiet --image-src remote --insecure --scanners vuln "$@" "localhost:5000/taquilla@$D"; }

for p in linux/amd64 linux/arm64; do
  echo "== $p"
  trivy --platform "$p" --severity HIGH,CRITICAL --format json 2>/dev/null | jq -r '.Results[]
    | "\(.Class)\t\((.Vulnerabilities // []) | group_by(.Severity) | map("\(.[0].Severity)=\(length)") | join(" "))"'
  trivy --platform "$p" --severity HIGH,CRITICAL --ignore-unfixed --format json 2>/dev/null \
    | jq -r '"con --ignore-unfixed: " + ([.Results[] | (.Vulnerabilities // []) | length] | add | tostring)'
done
for s in CRITICAL HIGH,CRITICAL; do
  trivy --platform linux/arm64 --severity "$s" --exit-code 1 >/dev/null 2>&1
  echo "--severity $s --exit-code 1 -> salida $?"
done
