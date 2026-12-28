#!/bin/bash
# Uso: plan.sh "<consulta>"
# Ejecuta EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) cinco veces en la base «grande» del contenedor
# $PG (taquilla-pg si no se dice otro),
# enseña el último plan y los tiempos de ejecución de las cinco, en ms.
Q="$1"
T=()
for i in 1 2 3 4 5; do
  docker exec "${PG:-taquilla-pg}" psql -U postgres -d grande -X -A -t -c "EXPLAIN (ANALYZE, BUFFERS, COSTS OFF) $Q" > /tmp/plan-$$.txt
  T+=("$(grep 'Execution Time' /tmp/plan-$$.txt | sed 's/.*: //; s/ ms//')")
done
cat /tmp/plan-$$.txt
echo "tiempos: ${T[*]}"
rm -f /tmp/plan-$$.txt
