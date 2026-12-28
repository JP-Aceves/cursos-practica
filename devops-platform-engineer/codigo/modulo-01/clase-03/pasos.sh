#!/usr/bin/env bash
# Clase 03: cortafuegos, NAT y nginx en la VM. Las rutas de ../despliegue están en este mismo código.
set -euxo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
sudo cp "$here/nftables.conf" /etc/nftables.conf
sudo nft -c -f /etc/nftables.conf
sudo systemd-run --on-active=120 --timer-property=AccuracySec=1s --unit=revertir-firewall nft delete table inet filtro
sudo nft -f /etc/nftables.conf
sudo nft list table inet filtro
sudo systemctl stop revertir-firewall.timer
sudo systemctl enable nftables
# nginx: upstream hacia los dos backends
sudo cp "$here/webdemo.conf" /etc/nginx/sites-available/webdemo
sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -sf /etc/nginx/sites-available/webdemo /etc/nginx/sites-enabled/webdemo
sudo nginx -t && sudo systemctl reload nginx
sleep 1                      # reload es asíncrono: los workers nuevos tardan un instante
for i in 1 2 3 4; do curl -s http://localhost/app/; done
# Certificado: mirar el de otro sitio
echo | openssl s_client -connect github.com:443 -servername github.com 2>/dev/null | openssl x509 -noout -subject -issuer -dates
