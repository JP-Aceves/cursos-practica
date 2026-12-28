#!/usr/bin/env bash
# Clase 02: las órdenes del laboratorio de red. Se ejecutan en `cliente`, `bastion` y `app` (lab-red.sh).
ip -br addr show eth0; ip route; ip route get 1.1.1.1; ss -tlnp
python3 subredes.py
# Capas: puerta de enlace, IP pública, nombre
ping -c1 -W2 172.30.0.1; ping -c1 -W2 1.1.1.1; ping -c1 -W2 example.com
ip route del default            # rompe la ruta
ip route add default via 172.30.0.1
resolvectl status; resolvectl query example.com; dig @1.1.1.1 example.com +short
# SSH
ssh-keygen -t ed25519 -C alumno@lab
ssh -N -f -L 9090:127.0.0.1:8081 app; curl -s http://localhost:9090/
ssh -N -f -R 9191:127.0.0.1:8000 bastion
sudo sshd -t && sudo sshd -T | grep -E 'allowgroups|passwordauthentication'
