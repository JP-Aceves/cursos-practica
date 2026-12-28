#!/bin/sh
echo "=== k"; node k-generico-y-abstracto.ts
echo "=== m"; node m-angulares.ts 2>&1 | grep -E "Error|error" | head -2
echo "=== test que falla"; node --test falla.test.ts 2>&1 | grep -E "✖|ℹ (tests|pass|fail)|expected|actual|AssertionError" | head -8; node --test falla.test.ts > /dev/null 2>&1; echo "salida=$?"
echo "=== node --test sin archivos"; mkdir -p /tmp/vacio && cd /tmp/vacio && node --test > /dev/null 2>&1; echo "salida=$?"
