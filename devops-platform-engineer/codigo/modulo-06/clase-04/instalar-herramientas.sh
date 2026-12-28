#!/usr/bin/env bash
# instalar-herramientas: TFLint 0.66 y OpenTofu 1.13 en Ubuntu Server 26.04 o WSL2 (amd64 o arm64).
# Cada fichero se baja de la release oficial y se comprueba con la suma fijada aquí, copiada de su checksums.
# La suma prueba que el fichero es el publicado en esa release; no prueba quién lo firmó.
# ShellCheck y jq ya los tienes del módulo 02 (apt).
set -euo pipefail

arq=$(dpkg --print-architecture)
case "$arq" in
  amd64) suma_tflint=22be11cadc25cd02401e94c0ccc91aa63467debb8485c2a755d98f4c0a9d1e2e
         suma_tofu=dcc51f35f3a909e5daa616059c61b3ef1c157e54a2786d457ab6ef19d03a6dfb ;;
  arm64) suma_tflint=1105a0a5ddee7cdac7957a3475571a946b839192ea1bc0c722c6c4686001067e
         suma_tofu=bf77bc8cdada8dec9ce3dc0af16c5ab891a8c03068cd74493ca105c72f8c78d5 ;;
  *) echo "arquitectura no prevista: $arq" >&2; exit 1 ;;
esac

d=$(mktemp -d)
trap 'rm -rf -- "${d:?}"' EXIT
cd "$d"

curl -fsSLO "https://github.com/terraform-linters/tflint/releases/download/v0.66.0/tflint_linux_${arq}.zip"
echo "$suma_tflint  tflint_linux_${arq}.zip" | sha256sum -c -
unzip -q "tflint_linux_${arq}.zip"
sudo install -m 0755 tflint /usr/local/bin/tflint

curl -fsSLO "https://github.com/opentofu/opentofu/releases/download/v1.13.9/tofu_1.13.9_${arq}.deb"
echo "$suma_tofu  tofu_1.13.9_${arq}.deb" | sha256sum -c -
sudo apt install -y "./tofu_1.13.9_${arq}.deb"

tflint --version
tofu version
