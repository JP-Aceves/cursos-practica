#!/usr/bin/env bash
# La «VM» del laboratorio en Docker: ubuntu:26.04 con systemd como PID 1 (privilegiada, solo para pruebas).
# En el camino del alumno esto es una VM con Ubuntu Server 26.04 o WSL2, no un contenedor.
set -euo pipefail
cd "$(dirname "$0")/lab"
docker build -t dv-m01-base .
docker run -d --name dv-m01-vm --privileged --cgroupns=host -v /sys/fs/cgroup:/sys/fs/cgroup:rw \
  --tmpfs /run --tmpfs /run/lock --hostname vm dv-m01-base /sbin/init
