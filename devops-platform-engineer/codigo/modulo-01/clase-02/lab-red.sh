#!/usr/bin/env bash
# Laboratorio de red del módulo 01 en Docker: un «portátil», un bastión con dos patas y un servidor privado.
# Imagen dv-m01-base: ubuntu:26.04 con openssh-server, nftables, iproute2, conntrack, nginx y python3.
set -euo pipefail
docker network create --subnet 172.30.0.0/24 dv-m01-pub >/dev/null
docker network create --subnet 172.30.1.0/24 --internal dv-m01-priv >/dev/null
run() { docker run -d --name "$1" --hostname "$2" --cap-add NET_ADMIN "${@:3}" dv-m01-base sleep infinity >/dev/null; }
run dv-m01-cliente cliente --network dv-m01-pub --ip 172.30.0.10
run dv-m01-bastion bastion --network dv-m01-pub --ip 172.30.0.20 --sysctl net.ipv4.ip_forward=1
docker network connect --ip 172.30.1.20 dv-m01-priv dv-m01-bastion
run dv-m01-app app --network dv-m01-priv --ip 172.30.1.15
docker ps --filter name=dv-m01- --format '{{.Names}}'
