#!/usr/bin/env bash
# grep, sed y awk sobre access.log. Cada bloque imprime lo que hace.
echo '--- grep -c: peticiones que acabaron en 5xx (ERE)'; grep -cE '" 5[0-9]{2} ' access.log
echo '--- grep -E con alternativa'; grep -E '"(POST|PUT) /compras' access.log | head -2
echo '--- grep BRE: \| y \{ \}'; grep -c 'login\|compras' access.log
echo '--- grep -o: solo la parte que casa'; grep -oE '[0-9]{1,3}(\.[0-9]{1,3}){3}' access.log | sort | uniq -c | sort -rn
echo '--- grep -q como condición'; if grep -qE '" 500 ' access.log; then echo "hay 500"; fi
echo '--- grep -v y -w'; grep -vc '/health' access.log
echo '--- sed: .* se come lo que puede (y saca los bytes, no el estado)'
sed -E 's/^([0-9.]+) .*"(GET|POST) ([^ ]+) .* ([0-9]{3}) .*/\1 \2 \3 \4/' access.log | head -2
echo '--- sed: [^"]* se detiene en la comilla'
sed -E 's/^([0-9.]+) .*"(GET|POST) ([^ ]+) [^"]*" ([0-9]{3}) .*/\1 \2 \3 \4/' access.log | head -2
echo '--- sed -n con rango y p'; sed -n '2,3p' access.log | cut -c1-60
echo '--- sed: borrar líneas'; sed '/\/health/d' access.log | wc -l
