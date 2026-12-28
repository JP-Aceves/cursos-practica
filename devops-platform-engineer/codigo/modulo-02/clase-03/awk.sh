#!/usr/bin/env bash
# Ejercicio 4: peticiones y bytes por código de estado, con awk.
echo '--- el programa'
awk '{ n[$9]++; b[$9] += $10 }
     END { for (c in n)
             printf "%s %d %d\n", c, n[c], b[c] }' access.log | sort
echo '--- sin sort el orden de for (c in n) no está definido: awk de Ubuntu:'; readlink -f "$(command -v awk)"
echo '--- BEGIN y END, NR, NF'
awk 'BEGIN { print "estado bytes" } $9 >= 500 { print NR ": " $9, $10 } END { print NR " líneas" }' access.log
echo '--- -F para otro separador'
printf 'api;200;12\nbd;500;3\n' | awk -F';' '$2 != 200 { print $1 " falló con " $2 }'
echo '--- ¿bytes con gawk --lint?'
