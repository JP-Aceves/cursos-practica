#!/usr/bin/env bash
# El shebang lo lee el núcleo al ejecutar el fichero; bash script.sh lo trata como un comentario.
cd /tmp
printf '#!/bin/sh\n[[ 1 == 1 ]] && echo "con [[ ]] funciona"\n' > con-sh.sh
printf '#!/usr/bin/env bash\n[[ 1 == 1 ]] && echo "con [[ ]] funciona"\n' > con-env.sh
chmod +x con-sh.sh con-env.sh
echo "--- /bin/sh en esta imagen:"; readlink -f /bin/sh
echo "--- ./con-sh.sh"; ./con-sh.sh; echo "código: $?"
echo "--- ./con-env.sh"; ./con-env.sh; echo "código: $?"
echo "--- bash con-sh.sh (el shebang no cuenta)"; bash con-sh.sh
echo "--- quién es bash"; command -v bash; env bash -c 'echo "$BASH_VERSION"'
