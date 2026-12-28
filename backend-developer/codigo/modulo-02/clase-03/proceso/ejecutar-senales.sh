#!/bin/sh
echo "=== SIGTERM sin oyente"
node s-sigterm-sin-oyente.ts & pid=$!
sleep 1; kill -TERM $pid; wait $pid; echo "salida=$?"
echo "=== SIGTERM con oyente"
node 04-apagado.ts & pid=$!
sleep 1; kill -TERM $pid; wait $pid; echo "salida=$?"
echo "=== SIGKILL"
node 04-apagado.ts > /dev/null & pid=$!
sleep 1; kill -KILL $pid; wait $pid; echo "salida=$?"
echo "=== --watch"
cp watch-demo.ts /tmp/w.ts
cd /tmp
node --watch w.ts & pid=$!
sleep 1.5
sed -i 's/versión 1/versión 2/' w.ts
sleep 1.5
kill -TERM $pid; wait $pid
