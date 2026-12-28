FROM ubuntu:26.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update -qq && apt-get install -y -qq systemd systemd-resolved netplan.io nftables openssh-server \
    openssh-client iproute2 iputils-ping dnsutils python3 curl sudo nginx libnginx-mod-stream conntrack adduser \
    less procps openssl netcat-openbsd ca-certificates xz-utils postgresql redis-server \
    && rm -rf /var/lib/apt/lists/*
