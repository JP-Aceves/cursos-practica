#!/usr/bin/env bash
# Comprueba en tu Engine lo que cambió en la serie 29: cgroups, nofile, --link y seccomp.
set -uo pipefail
PREFIJO="${PREFIJO:-taquilla}"

echo "--- cgroup"
docker info --format 'cgroup v{{.CgroupVersion}}, driver {{.CgroupDriver}}'
docker run --rm ubuntu:26.04 stat -fc %T /sys/fs/cgroup        # cgroup2fs si es v2

echo "--- nofile: el límite de serie y con --ulimit"
docker run --rm ubuntu:26.04 sh -c 'echo soft=$(ulimit -Sn) hard=$(ulimit -Hn)'
docker run --rm --ulimit nofile=65536:65536 ubuntu:26.04 sh -c 'echo soft=$(ulimit -Sn) hard=$(ulimit -Hn)'

echo "--- --link en el bridge por defecto"
docker run -d --name "$PREFIJO-cola" redis:8 >/dev/null
docker run --rm --link "$PREFIJO-cola:cola" ubuntu:26.04 sh -c \
  'env | grep -i cola || echo "sin variables COLA_*"; getent hosts cola'
docker rm -f "$PREFIJO-cola" >/dev/null

echo "--- seccomp: AF_ALG (CVE-2026-31431)"
docker run --rm python:3.14-slim python -c \
  "import socket; socket.socket(38, socket.SOCK_SEQPACKET, 0); print('AF_ALG abierto')" 2>&1 | tail -1
