#!/usr/bin/env bash
# Clase 01: lo que se ejecuta, en orden, en una VM con Ubuntu Server 26.04 (con sudo).
set -euxo pipefail
grep VERSION= /etc/os-release; systemctl --version | head -1; sudo --version | head -1
sudo adduser --system --group --no-create-home webdemo
for p in 8081 8082; do
  sudo install -d -o webdemo -g webdemo -m 0750 /srv/webdemo/$p
  echo "<h1>backend $p</h1>" | sudo tee /srv/webdemo/$p/index.html >/dev/null
  sudo chown webdemo:webdemo /srv/webdemo/$p/index.html
  sudo chmod 0640 /srv/webdemo/$p/index.html
done
ls -lR /srv/webdemo
sudo cp "$(dirname "$0")/webdemo@.service" /etc/systemd/system/webdemo@.service
sudo systemd-analyze verify /etc/systemd/system/webdemo@8081.service
sudo systemctl daemon-reload
sudo systemctl enable --now webdemo@8081 webdemo@8082
sleep 1
ss -tlpn | grep 808
# Parada y fallos
sudo kill -KILL "$(systemctl show -p MainPID --value webdemo@8081)"; sleep 3
systemctl show -p MainPID,NRestarts,Result webdemo@8081
journalctl -u webdemo@8081 --no-pager -n 12
sudo kill -TERM "$(systemctl show -p MainPID --value webdemo@8082)"; sleep 3
systemctl is-active webdemo@8082 || true
sudo systemctl start webdemo@8082
# Endurecer
sudo systemd-analyze security webdemo@8081 --no-pager | tail -1
sudo install -d /etc/systemd/system/webdemo@.service.d
sudo cp "$(dirname "$0")/endurecer.conf" /etc/systemd/system/webdemo@.service.d/endurecer.conf
sudo systemctl daemon-reload; sudo systemctl restart webdemo@8081
sudo systemd-analyze security webdemo@8081 --no-pager | tail -1
# Repositorio de Docker
bash "$(dirname "$0")/docker.sources.sh"
