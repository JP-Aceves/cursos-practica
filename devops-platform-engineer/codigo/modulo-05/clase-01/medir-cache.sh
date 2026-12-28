#!/usr/bin/env bash
# Mide «npm ci» de Taquilla con ~/.npm vacío (fallo de caché) y con ~/.npm relleno (acierto).
# Cinco repeticiones de cada una, alternadas, y la mediana. Uso: medir-cache.sh [carpeta de taquilla] [prefijo]
set -euo pipefail
taquilla="$(cd "${1:-$(dirname "$0")/../taquilla}" && pwd)"
prefijo="${2:-taquilla}"
imagen="node:26-slim"
volumen="$prefijo-npm-cache"

correr() { # $1 = argumentos de montaje de la caché
  local inicio fin
  inicio="$(date +%s.%N)"
  # shellcheck disable=SC2086
  docker run --rm $1 -v "$taquilla/package.json":/src/package.json:ro -v "$taquilla/package-lock.json":/src/package-lock.json:ro \
    "$imagen" sh -c 'mkdir /w && cp /src/package*.json /w && cd /w && npm ci --no-audit --no-fund >/dev/null 2>&1'
  fin="$(date +%s.%N)"
  awk -v a="$inicio" -v b="$fin" 'BEGIN { printf "%.1f\n", b - a }'
}

mediana() { sort -n | awk '{ v[NR] = $1 } END { print v[int((NR + 1) / 2)] }'; }

docker volume create "$volumen" >/dev/null
docker run --rm -v "$volumen":/root/.npm -v "$taquilla/package.json":/src/package.json:ro -v "$taquilla/package-lock.json":/src/package-lock.json:ro \
  "$imagen" sh -c 'mkdir /w && cp /src/package*.json /w && cd /w && npm ci --no-audit --no-fund >/dev/null 2>&1'

# Alternadas, para que una subida de carga de la máquina afecte a las dos por igual.
: >/tmp/"$prefijo"-cache-fallo.txt
: >/tmp/"$prefijo"-cache-acierto.txt
for i in 1 2 3 4 5; do
  echo "fallo $(correr '')" | tee -a /tmp/"$prefijo"-cache-fallo.txt
  echo "acierto $(correr "-v $volumen:/root/.npm")" | tee -a /tmp/"$prefijo"-cache-acierto.txt
done
echo "mediana fallo:   $(awk '{print $2}' /tmp/"$prefijo"-cache-fallo.txt | mediana) s"
echo "mediana acierto: $(awk '{print $2}' /tmp/"$prefijo"-cache-acierto.txt | mediana) s"
docker volume rm "$volumen" >/dev/null
