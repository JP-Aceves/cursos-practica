#!/usr/bin/env bash
# Ejecuta la imagen de Taquilla, por digest, con Podman sin root dentro de un contenedor.
# Uso: PREFIJO=taquilla bash podman.sh sha256:<digest>
# En tu VM no hace falta el contenedor: instala Podman y ejecuta las órdenes de "podman" tal cual.
# Dentro de Docker, el almacenamiento overlay falla al ejecutar ("exec ...: Invalid argument"): se usa vfs.
set -euo pipefail
PREFIJO="${PREFIJO:-taquilla}"
D="${1:?uso: podman.sh sha256:...}"
IMAGEN="$PREFIJO-registro:5000/taquilla@$D"

docker run --rm --privileged --user podman --network "$PREFIJO-red" quay.io/podman/stable:latest sh -c "
  P='podman --storage-driver=vfs'
  \$P pull --tls-verify=false $IMAGEN >/dev/null 2>&1
  echo '--- información'
  \$P info --format 'rootless={{.Host.Security.Rootless}} cgroups={{.Host.CgroupsVersion}} red={{.Host.NetworkBackend}} runtime={{.Host.OCIRuntime.Name}}'
  echo '--- usuario y mapa de UID dentro del contenedor'
  \$P run --rm --entrypoint sh $IMAGEN -c 'id; cat /proc/self/uid_map'
  echo '--- el mismo entrypoint.sh'
  \$P run --rm $IMAGEN node -p 'process.arch + \" \" + process.version'
  \$P run --rm -e ESPERAR=nada:1 -e ESPERAR_PLAZO=1 $IMAGEN node -p 1; echo salida=\$?
  echo '--- config.json (runtime-spec) de un paquete rootless'
  mkdir /tmp/b && cd /tmp/b && crun spec --rootless && grep -E 'ociVersion|\"type\": \"(pid|network|ipc|uts|user|cgroup|mount)\"' config.json
"
echo "--- el mismo mapa en Docker (daemon como root)"
docker run --rm --entrypoint cat "localhost:${PUERTO:-5001}/taquilla@$D" /proc/self/uid_map
