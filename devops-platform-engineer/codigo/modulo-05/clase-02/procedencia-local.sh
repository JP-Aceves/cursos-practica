#!/usr/bin/env bash
# La procedencia que BuildKit adjunta a una imagen, firmada y verificada en local con cosign y una clave de prueba.
# No usa GitHub ni Sigstore público: es el equivalente en miniatura de actions/attest y gh attestation verify.
# Uso: procedencia-local.sh <digest de la imagen> <digest de otra imagen sin atestación> [prefijo]
set -euo pipefail
digest="${1:?uso: procedencia-local.sh sha256:... sha256:... [prefijo]}"
otro="${2:?falta el digest de otra imagen}"
prefijo="${3:-taquilla}"
cosign_imagen="${COSIGN:-ghcr.io/sigstore/cosign/cosign:v3.1.4}"
secretos="$(cd "$(dirname "$0")/../taquilla/plataforma/secretos" && pwd)"
puerto="${PUERTO:-5001}"
export COSIGN_PASSWORD="${COSIGN_PASSWORD:-prueba-local}"

cosign() {
  docker run --rm --network "container:$prefijo-registro" -e COSIGN_PASSWORD -v "$secretos":/k -w /k "$cosign_imagen" "$@"
}

echo "--- 1. La procedencia que adjuntó BuildKit (linux/arm64), en lo que importa"
docker buildx imagetools inspect "localhost:$puerto/taquilla@$digest" --format '{{ json .Provenance }}' >"$secretos/procedencia-todas.json"
jq '."linux/arm64".SLSA' "$secretos/procedencia-todas.json" >"$secretos/procedencia.json"
jq '{buildType: .buildDefinition.buildType,
     argumentos: .buildDefinition.externalParameters.request.args,
     dependencias: [.buildDefinition.resolvedDependencies[].uri],
     builder: .runDetails.builder}' "$secretos/procedencia.json"

echo "--- 2. Firmarla como atestación de la imagen, con la clave de prueba"
cosign attest --key cosign.key --signing-config signing-config.json --type slsaprovenance1 \
  --predicate procedencia.json --yes "localhost:5000/taquilla@$digest" 2>&1 | grep -v '^$' || true

echo "--- 3. Verificar con la clave pública: debe pasar"
cosign verify-attestation --key cosign.pub --insecure-ignore-tlog --type slsaprovenance1 \
  "localhost:5000/taquilla@$digest" 2>&1 | grep -E 'Verification|^Error' || true

echo "--- 4. Verificar con otra clave: debe fallar"
cosign generate-key-pair --output-key-prefix otra >/dev/null 2>&1 || true
cosign verify-attestation --key otra.pub --insecure-ignore-tlog --type slsaprovenance1 \
  "localhost:5000/taquilla@$digest" 2>&1 | head -3 || true

echo "--- 5. Verificar otra imagen que no tiene atestación de procedencia: debe fallar"
cosign verify-attestation --key cosign.pub --insecure-ignore-tlog --type slsaprovenance1 \
  "localhost:5000/taquilla@$otro" 2>&1 | head -3 || true
echo "--- 6. Lo que dice la procedencia de esa otra imagen: se construyó con otro argumento"
docker buildx imagetools inspect "localhost:$puerto/taquilla@$otro" --format '{{ json .Provenance }}' \
  | jq '."linux/arm64".SLSA.buildDefinition.externalParameters.request.args'
rm -f "$secretos"/otra.key "$secretos"/otra.pub "$secretos"/procedencia-todas.json
