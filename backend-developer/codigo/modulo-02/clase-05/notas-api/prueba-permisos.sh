#!/bin/sh
ln -sf /etc/passwd data/enlace  # crea el enlace de la prueba; bórralo después
echo "=== sin --permission"; node --env-file=.env prueba-permisos.ts
echo "=== --permission, solo lectura del proyecto"; node --permission --allow-fs-read=. --env-file=.env prueba-permisos.ts
echo "=== --permission, sin lectura de '.'"; node --permission --env-file=.env prueba-permisos.ts 2>&1 | head -8
echo "=== --permission con --allow-net"; node --permission --allow-fs-read=. --allow-net --env-file=.env prueba-permisos.ts
