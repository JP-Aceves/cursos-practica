#!/bin/sh
for f in a-type b-enum c-namespace-valor d-namespace-tipos e-parameter-property f-private-campo g-import-alias h-decorador i-import-tipo-sin-type j-import-tipo-con-type k-generico-y-abstracto l-const-assertion; do
  echo "=== $f"; node $f.ts 2>&1 | grep -v "^ *at \|^$\|^Node.js\|^file://\|\^" | head -6
done
