#!/usr/bin/env bash
# Los comandos de la clase 03 tal como se escriben en los apuntes y la presentación.
grep -cE '" 5[0-9]{2} ' access.log
grep -c 'login\|compras' access.log
grep -vc '/health' access.log
if grep -qE '" 500 ' access.log; then
  echo "hay 500"
fi
jq -r '.items[] | "\(.id)\t\(.nombre)"' eventos.json | head -3
jq -r --arg c "Sevilla" \
  '.items[] | select(.ciudad == $c)
   | .nombre' eventos.json
