#!/bin/sh
for f in 01-emitter.ts 03-error-con-oyente.ts; do echo "=== $f"; node $f; echo "salida=$?"; done
echo "=== 02-error-sin-oyente.ts"; node 02-error-sin-oyente.ts 2>&1 | head -12; 
node 02-error-sin-oyente.ts >/dev/null 2>&1; echo "salida=$?"
for f in s-normal s-exit s-exitcode s-excepcion s-rechazo s-rechazo-await s-exit-pendiente; do
  echo "=== $f"; node $f.ts > /tmp/salida.txt 2>&1; c=$?; head -c 300 /tmp/salida.txt | head -5; echo "salida=$c"
done
echo "=== 05"; node 05-excepcion-limpieza.ts; echo "salida=$?"
