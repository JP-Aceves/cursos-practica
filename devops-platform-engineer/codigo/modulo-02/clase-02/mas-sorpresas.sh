#!/usr/bin/env bash
# Más excepciones de set -e, cada una en su subshell para que una no tape a la siguiente.
t() { echo "--- $1"; shift; bash -c "$@" 2>&1; echo "código: $?"; }

t "lista &&: el fallo no al final no mata" 'set -e; false && echo no; echo sigo'
t "a && b || c: si b falla, corre c" 'set -e; true && false || echo "corre c aunque falló b"; echo sigo'
t "tubería sin pipefail: solo cuenta el último" 'set -e; false | cat; echo sigo'
t "tubería con pipefail" 'set -eo pipefail; false | cat; echo sigo'
t "\$(...) no hereda -e" 'set -e; x=$(false; echo dentro); echo "x=$x"'
t "con inherit_errexit" 'set -e; shopt -s inherit_errexit; x=$(false; echo dentro) ; echo "x=$x"'
t "con ! delante no se detiene" 'set -e; ! false; echo sigo'
t "set -u: variable sin definir" 'set -u; echo "$nada"; echo sigo'
t "set -u: con valor por defecto" 'set -u; echo "${nada:-vacía}"; echo sigo'
t "pipefail con yes | head: SIGPIPE" 'set -o pipefail; yes | head -n1; echo "PIPESTATUS=${PIPESTATUS[*]} código del if: $?"'
t "pipefail y grep -q" 'set -o pipefail; seq 1 200000 | grep -q 1; echo "código: $?"'
t "PIPESTATUS se pisa con el siguiente comando" 'false | true; echo "${PIPESTATUS[*]}"; echo "${PIPESTATUS[*]}"'
