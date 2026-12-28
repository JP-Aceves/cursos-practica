#!/usr/bin/env bash
# instalar-terraform: Terraform 1.16 desde el repositorio apt de HashiCorp, con la versión fijada.
# Para Ubuntu Server 26.04 o WSL2 con Ubuntu. Las órdenes son las de la página de instalación de HashiCorp,
# más una comprobación: la huella de la clave es la que HashiCorp publica en su página de seguridad.
set -euo pipefail

huella=D55C0D1AC78A8D8126CB631CFC9CA96ACA026560
wget -O - https://apt.releases.hashicorp.com/gpg | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg
gpg --show-keys --with-colons /usr/share/keyrings/hashicorp-archive-keyring.gpg | grep -q ":$huella:" \
  || { echo "la clave descargada no es la de HashiCorp: para" >&2; exit 1; }
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(grep -oP '(?<=UBUNTU_CODENAME=).*' /etc/os-release || lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/hashicorp.list
sudo apt update
# Sin versión, apt instalaría la última (la 1.17), que el código del curso no admite.
sudo apt install -y terraform=1.16.7-1
sudo apt-mark hold terraform
terraform version
