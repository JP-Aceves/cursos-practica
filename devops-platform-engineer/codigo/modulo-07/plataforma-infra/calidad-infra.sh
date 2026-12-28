#!/usr/bin/env bash
# calidad-infra: formato, validación, TFLint y pruebas de Terraform, y los scripts con ShellCheck.
# Lo mismo en local y en el pipeline. Sale con 0 solo si todo pasa.
# Necesita terraform, tflint, shellcheck y jq en el PATH.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1

estado=0
paso() { echo "calidad-infra: $*"; }

paso "scripts (operacion/calidad.sh)"
bash operacion/calidad.sh || estado=1
shellcheck calidad-infra.sh operacion/poner-database-url.sh || estado=1

paso "terraform fmt"
terraform fmt -check -recursive || estado=1

# Sin backend: validate no necesita el estado ni credenciales.
for raiz in aws/estado/ aws/cuenta/ aws/envs/*/; do
  paso "validate $raiz"
  terraform -chdir="$raiz" init -backend=false -input=false > /dev/null || estado=1
  terraform -chdir="$raiz" validate || estado=1
done

# --recursive equivale a --chdir en cada carpeta, y cada carpeta busca su propio .tflint.hcl:
# sin --config con ruta absoluta, el plugin de AWS no se carga en ninguna.
paso "tflint"
tflint --init --config="$PWD/.tflint.hcl" > /dev/null
tflint --recursive --config="$PWD/.tflint.hcl" --minimum-failure-severity=warning || estado=1

for modulo in modules/*/; do
  [[ -d "$modulo/tests" ]] || continue
  paso "terraform test $modulo"
  terraform -chdir="$modulo" init -backend=false -input=false > /dev/null || estado=1
  terraform -chdir="$modulo" test || estado=1
done

if ((estado)); then
  echo "calidad-infra: FALLA" >&2
else
  echo "calidad-infra: todo en orden"
fi
exit "$estado"
