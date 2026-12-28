#!/usr/bin/env bash
# Construye Taquilla para amd64 y arm64, la publica en el registro local por digest, pasa la puerta de
# Trivy, la promueve a una etiqueta de versión, la firma y deja el digest en plataforma/digest.txt.
set -euo pipefail

PREFIJO="${PREFIJO:-taquilla}"
PUERTO="${PUERTO:-5001}"
VERSION="${VERSION:-6.0.0}"
TRIVY="${TRIVY:-aquasec/trivy:0.76.2}"
export PREFIJO PUERTO
cd "$(dirname "$0")/.."

bash plataforma/registro.sh >/dev/null

# 1. Construir y publicar con una etiqueta de candidata: todavía no es la versión.
meta="$(mktemp)"
REGISTRO="$PREFIJO-registro:5000" docker buildx bake --builder "$PREFIJO-builder" publicar \
  --set "publicar.tags=$PREFIJO-registro:5000/taquilla:candidata" --metadata-file "$meta"
digest="$(jq -r '.publicar["containerimage.digest"]' <"$meta")"
rm -f "$meta"
echo "candidata: $digest"

# 2. La puerta: si hay una vulnerabilidad CRITICAL en cualquiera de las dos arquitecturas, no se promueve.
for plataforma in linux/amd64 linux/arm64; do
  informe="$(docker run --rm --network "container:$PREFIJO-registro" -v "$PREFIJO-trivy-cache":/root/.cache "$TRIVY" \
    image --quiet --image-src remote --insecure --platform "$plataforma" \
    --scanners vuln --severity CRITICAL --exit-code 1 "localhost:5000/taquilla@$digest" 2>&1)" \
    || { echo "$informe"; echo "puerta cerrada en $plataforma: no se promueve $digest"; exit 1; }
  echo "Trivy $plataforma: sin CRITICAL"
done

# 3. Promover: la etiqueta de versión apunta al mismo digest (no se reconstruye nada).
docker buildx imagetools create -t "localhost:$PUERTO/taquilla:$VERSION" "localhost:$PUERTO/taquilla@$digest"

# 4. Firmar y adjuntar el SBOM.
bash plataforma/firmar.sh "$digest"

# 5. El digest, para quien lo despliegue.
echo "localhost:$PUERTO/taquilla@$digest" >plataforma/digest.txt
echo "publicada: $(cat plataforma/digest.txt)"
