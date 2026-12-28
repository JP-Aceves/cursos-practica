#!/bin/sh
# Construye cada variante y enseña el tamaño del JavaScript y el desglose por paquete.
for v in 1-antes 2-lodash-es 3-import-dinamico; do
  cp variantes/$v.js src/main.js
  echo "== $v"
  npx vite build 2>&1 | grep -E "dist/assets|built in"
  node resumen-stats.mjs
done
