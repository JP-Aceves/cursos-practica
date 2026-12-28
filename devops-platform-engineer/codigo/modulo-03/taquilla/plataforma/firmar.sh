#!/usr/bin/env bash
# Firma una imagen por digest con una clave local, adjunta su SBOM como atestación y verifica las dos cosas.
# Sin Sigstore público: la configuración de firma va vacía (sin Fulcio, sin Rekor, sin OIDC).
# Uso: firmar.sh <digest sha256:...>
set -euo pipefail

PREFIJO="${PREFIJO:-taquilla}"
COSIGN="${COSIGN:-ghcr.io/sigstore/cosign/cosign:v3.1.4}"
digest="${1:?uso: firmar.sh sha256:...}"
cd "$(dirname "$0")"
mkdir -p secretos
export COSIGN_PASSWORD="${COSIGN_PASSWORD:-prueba-local}"   # clave de ejemplo: la clave real, en un gestor de secretos

# El contenedor comparte la red del registro, así que para él el registro es localhost:5000 (HTTP permitido).
cosign() {
  docker run --rm --network "container:$PREFIJO-registro" -e COSIGN_PASSWORD \
    -v "$PWD/secretos":/k -w /k "$COSIGN" "$@"
}

[[ -f secretos/cosign.key ]] || cosign generate-key-pair
[[ -f secretos/signing-config.json ]] || cosign signing-config create >secretos/signing-config.json
imagen="localhost:5000/taquilla@$digest"

cosign sign --key cosign.key --signing-config signing-config.json --yes "$imagen"

# El SBOM que BuildKit adjuntó al construir, como atestación firmada de la misma imagen.
docker buildx imagetools inspect "localhost:${PUERTO:-5001}/taquilla@$digest" \
  --format '{{ json (index .SBOM "linux/arm64").SPDX }}' >secretos/sbom.spdx.json
cosign attest --key cosign.key --signing-config signing-config.json \
  --type spdxjson --predicate sbom.spdx.json --yes "$imagen"

cosign verify --key cosign.pub --insecure-ignore-tlog "$imagen" >/dev/null 2>&1
cosign verify-attestation --key cosign.pub --insecure-ignore-tlog --type spdxjson "$imagen" >/dev/null 2>&1
echo "firmada y verificada: $digest"
