#!/usr/bin/env bash
# Resuelve la etiqueta de una Action al SHA completo de su commit, en modo lectura (git ls-remote).
# Una etiqueta anotada tiene dos líneas: la del objeto de la etiqueta y la del commit (con ^{}); vale la segunda.
# Uso: resolver-sha.sh actions/checkout v7.0.1
#      -> uses: actions/checkout@<sha> # v7.0.1
set -euo pipefail
repo="${1:?uso: resolver-sha.sh propietario/repositorio etiqueta}"
etiqueta="${2:?falta la etiqueta}"
sha="$(git ls-remote "https://github.com/$repo.git" "refs/tags/$etiqueta" "refs/tags/$etiqueta^{}" \
  | awk '{ sha[$2] = $1 } END { print (sha["refs/tags/'"$etiqueta"'^{}"] != "" ? sha["refs/tags/'"$etiqueta"'^{}"] : sha["refs/tags/'"$etiqueta"'"]) }')"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || { echo "no encuentro $repo@$etiqueta" >&2; exit 1; }
echo "uses: $repo@$sha # $etiqueta"
