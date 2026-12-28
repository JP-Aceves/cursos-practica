#!/bin/sh
# Dentro del contenedor, en la carpeta avisos
echo "=== node --run start"; node --run start
echo "=== import sin extensión"; node src/sin-extension.ts 2>&1 | head -6
echo "=== ESM: import.meta.dirname y __dirname"; node src/dirname.ts
echo "=== CommonJS"; node src/cjs.cjs
echo "=== el entorno gana"; PUERTO=9999 node --env-file=.env src/main.ts
echo "=== varios ficheros, gana el último"; node --env-file=.env --env-file=produccion.env src/main.ts
echo "=== fichero que falta"; node --env-file=no-existe.env src/main.ts 2>&1 | head -3; echo "exit=$?"
node --env-file=no-existe.env src/main.ts >/dev/null 2>&1; echo "salida=$?"
echo "=== if-exists"; node --env-file-if-exists=no-existe.env src/main.ts
echo "=== --run sin nombre"; node --run; echo "salida=$?"
echo "=== --env-file con --run"; node --env-file=.env --run mostrar
echo "=== run mostrar sin env"; node --run mostrar
echo "=== --watch con --run"; node --watch --run mostrar 2>&1 | head -3
