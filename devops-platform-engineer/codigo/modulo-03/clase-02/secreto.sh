#!/usr/bin/env bash
# Un token entra al build por ARG y por --mount=type=secret; se busca en el historial, en las atestaciones
# (procedencia mode=max y SBOM) y con Trivy.
# Uso: PREFIJO=taquilla bash secreto.sh   (desde codigo/modulo-03/clase-02; el registro de la clase 01 ya arrancado)
set -euo pipefail
PREFIJO="${PREFIJO:-taquilla}"
PUERTO="${PUERTO:-5001}"
BUILDER="$PREFIJO-builder"
TRIVY="${TRIVY:-aquasec/trivy:0.76.2}"
# Un token falso con el formato de GitHub (ghp_ y 36 caracteres), el que usa el registro npm de GitHub
# Packages. Trivy reconoce ese formato; uno inventado sin formato no lo vería. Se genera en cada ejecución.
TOKEN="ghp_$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 36 || true)"
cd privado

# El "registro npm privado": un servidor de 60 líneas que exige el token.
docker run -d --name "$PREFIJO-privado" --network "$PREFIJO-red" -e TOKEN="$TOKEN" \
  -v "$PWD/servidor.py":/s.py:ro python:3.14-slim python -u /s.py >/dev/null
NPMRC="$(mktemp)"
trap 'docker rm -f "$PREFIJO-privado" >/dev/null 2>&1; rm -f "$NPMRC"' EXIT
sleep 2
IP="$(docker inspect -f "{{(index .NetworkSettings.Networks \"$PREFIJO-red\").IPAddress}}" "$PREFIJO-privado")"
printf 'sin token: HTTP %s\n' "$(docker run --rm --network "$PREFIJO-red" curlimages/curl:8.10.1 \
  -s -o /dev/null -w '%{http_code}' 'http://'"$PREFIJO"'-privado:8080/@taquilla%2faviso')"

# Los pasos RUN del builder no resuelven nombres de la red de Docker: se le da la IP con --add-host.
# Cada imagen se carga en el almacén local y se publica con SBOM y procedencia mode=max, como Taquilla.
construir() {
  local nombre="$1"; shift
  docker buildx build --builder "$BUILDER" --add-host "taquilla-privado:$IP" --load \
    -t "$PREFIJO-$nombre:1" "$@" . >/dev/null 2>&1
  docker buildx build --builder "$BUILDER" --add-host "taquilla-privado:$IP" --push \
    --sbom=true --provenance=mode=max -t "$PREFIJO-registro:5000/secreto-$nombre:1" "$@" . >/dev/null 2>&1
}
printf '@taquilla:registry=http://taquilla-privado:8080/\n//taquilla-privado:8080/:_authToken=%s\n' "$TOKEN" >"$NPMRC"
construir mal -f Dockerfile.mal --build-arg NPM_TOKEN="$TOKEN"
construir bien -f Dockerfile.bien --secret id=npmrc,src="$NPMRC"

for imagen in mal bien; do
  echo "== $imagen"
  echo "token en docker history: $(docker history --no-trunc "$PREFIJO-$imagen:1" | grep -c "$TOKEN" || true) líneas"
  echo "token en las atestaciones (SBOM y procedencia): $(docker buildx imagetools inspect \
    "localhost:$PUERTO/secreto-$imagen:1" --format '{{ json . }}' | grep -o "$TOKEN" | wc -l | tr -d ' ') veces"
  docker run --rm --entrypoint sh "$PREFIJO-$imagen:1" -c \
    'ls /root/.npmrc 2>&1; node -e "console.log(require(\"@taquilla/aviso\")())"'
  # Trivy: secretos en los ficheros de cada capa y en la configuración (historial incluido), y ARG sospechosos.
  echo "Trivy: $(docker run --rm -v /var/run/docker.sock:/var/run/docker.sock "$TRIVY" image --quiet \
    --scanners secret --image-config-scanners secret,misconfig --format json "$PREFIJO-$imagen:1" 2>/dev/null \
    | jq -r '[.Results[]? as $r | ($r.Secrets[]? | "secreto \(.RuleID) (\(.Severity)) en \($r.Target)"),
              ($r.Misconfigurations[]? | "\(.ID) (\(.Severity))")] | if length == 0 then "nada" else join("; ") end')"
done
