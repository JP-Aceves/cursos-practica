#!/bin/sh
# Mide todas las páginas de la clase 02 (3 pasadas cada una) con el servidor en el puerto 8109.
cd "$(dirname "$0")"
for p in base sin-prioridad lazy fundido js fondo banner preload-js srcset una-sola fuente-swap fuente-ajustada script-bloquea script-defer script-modulo; do
  node medir.mjs http://127.0.0.1:8109/$p.html 3
done
