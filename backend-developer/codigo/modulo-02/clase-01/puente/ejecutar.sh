#!/bin/sh
for f in tipos igualdad verdadero funciones datos this modulos promesas fetch tipos-ts borrado; do
  echo "=== node $f.ts"; node $f.ts; echo "salida=$?"
done
