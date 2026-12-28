#!/bin/sh
# Se ejecuta dentro del contenedor: sh ejecutar.sh
echo "--- 1. primera línea de 20 ejecuciones, módulo principal"
for i in $(seq 20); do node 01-timer-o-immediate.ts | head -1; done | sort | uniq -c
echo "--- 2. primera línea de 20 ejecuciones, dentro de un callback de E/S"
for i in $(seq 20); do node 02-dentro-de-io.ts | head -1; done | sort | uniq -c
echo "--- 3. orden en ESM"; node 03-orden.ts
echo "--- 3. orden en CommonJS"; node 03-orden.cts
echo "--- 4. inanición"; node 04-hambre.ts nextTick; node 04-hambre.ts setImmediate
echo "--- 5. pool por defecto"; node 05-pool.ts
echo "--- 5. pool con UV_THREADPOOL_SIZE=8"; UV_THREADPOOL_SIZE=8 node 05-pool.ts
echo "--- 6. bloqueo"
for i in 1 2 3; do node 06-bloqueo.ts; done
for i in 1 2 3; do node 06-bloqueo.ts map; done
echo "--- 7. lag"; for i in 1 2 3; do node 07-lag.ts; done
echo "--- 8. redos"; for i in 1 2 3; do node 08-redos.ts; echo; done
echo "--- 9. json"; for i in 1 2 3; do node 09-json.ts; done
echo "--- 10. trozos"; for i in 1 2 3; do node 10-trozos.ts seguido; node 10-trozos.ts trozos; done
