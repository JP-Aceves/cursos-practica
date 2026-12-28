#!/usr/bin/env bash
# Lee las cabeceras del límite de descargas de Docker Hub con el repositorio de prueba de Docker.
# Es una petición anónima: no usa ninguna cuenta ni credencial. Una petición HEAD no cuenta como descarga.
set -euo pipefail
token="$(curl -s 'https://auth.docker.io/token?service=registry.docker.io&scope=repository:ratelimitpreview/test:pull' \
  | python3 -I -c 'import sys, json; print(json.load(sys.stdin)["token"])')"
curl -s --head -H "Authorization: Bearer $token" \
  https://registry-1.docker.io/v2/ratelimitpreview/test/manifests/latest \
  | grep -i -E '^(ratelimit-limit|ratelimit-remaining)'
