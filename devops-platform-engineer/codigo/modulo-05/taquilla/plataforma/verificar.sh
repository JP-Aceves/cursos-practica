#!/usr/bin/env bash
# Comprueba la imagen publicada: dos arquitecturas, usuario numérico no root, firma, SBOM y Trivy.
# Sale con 0 si todo pasa y con 1 si falla alguna comprobación.
set -uo pipefail

PREFIJO="${PREFIJO:-taquilla}"
COSIGN="${COSIGN:-ghcr.io/sigstore/cosign/cosign:v3.1.4}"
TRIVY="${TRIVY:-aquasec/trivy:0.76.2}"
cd "$(dirname "$0")"
imagen="$(cat digest.txt)"                      # localhost:PUERTO/taquilla@sha256:...
interna="localhost:5000/taquilla@${imagen#*@}"  # el mismo digest, visto desde el contenedor
fallos=0
ok() { echo "OK     $1"; }
mal() { echo "FALLA  $1"; fallos=$((fallos + 1)); }

archs="$(docker buildx imagetools inspect "$imagen" --format '{{range .Manifest.Manifests}}{{if ne .Platform.OS "unknown"}}{{.Platform.OS}}/{{.Platform.Architecture}} {{end}}{{end}}')"
[[ "$archs" == *linux/amd64* && "$archs" == *linux/arm64* ]] && ok "arquitecturas: $archs" || mal "arquitecturas: $archs"

usuario="$(docker buildx imagetools inspect "$imagen" --format '{{ (index .Image "linux/arm64").Config.User }}')"
[[ "$usuario" =~ ^[1-9][0-9]*(:[0-9]+)?$ ]] && ok "usuario numérico no root: $usuario" || mal "usuario: '$usuario'"

cosign() {
  docker run --rm --network "container:$PREFIJO-registro" -v "$PWD/secretos":/k -w /k "$COSIGN" "$@"
}
cosign verify --key cosign.pub --insecure-ignore-tlog "$interna" >/dev/null 2>&1 && ok "firma verificada" || mal "firma"
cosign verify-attestation --key cosign.pub --insecure-ignore-tlog --type spdxjson "$interna" >/dev/null 2>&1 \
  && ok "SBOM firmado" || mal "SBOM"

docker run --rm --network "container:$PREFIJO-registro" -v "$PREFIJO-trivy-cache":/root/.cache "$TRIVY" \
  image --quiet --image-src remote --insecure --scanners vuln --severity CRITICAL --exit-code 1 "$interna" >/dev/null 2>&1 \
  && ok "Trivy: sin CRITICAL" || mal "Trivy: hay CRITICAL"

exit $((fallos > 0))
