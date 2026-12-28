#!/usr/bin/env bash
# Node.js en el servidor: tarball oficial de nodejs.org, con la firma de SHASUMS256.txt comprobada
# (la secuencia de «Verifying binaries» del README de Node.js, con sha256sum en vez de shasum).
set -euo pipefail
cd "$(mktemp -d)"
V=v26.13.1
A=linux-x64                    # en arm64: linux-arm64
U=https://nodejs.org/dist/$V
curl -fsSLO "$U/node-$V-$A.tar.xz"
curl -fsSLO "$U/SHASUMS256.txt.asc"
curl -fsSLo nodejs-keyring.kbx \
  https://github.com/nodejs/release-keys/raw/HEAD/gpg/pubring.kbx
gpgv --keyring=./nodejs-keyring.kbx \
  --output SHASUMS256.txt < SHASUMS256.txt.asc
sha256sum --check --ignore-missing SHASUMS256.txt
sudo mkdir -p /opt/node && sudo tar -xJf "node-$V-$A.tar.xz" \
  -C /opt/node --strip-components=1
/opt/node/bin/node -v
