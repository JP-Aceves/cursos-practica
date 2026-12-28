#!/usr/bin/env bash
# Ejercicio 3: el contador que se pierde en una tubería.
printf 'uno\ndos\ntres\n' > /tmp/lineas.txt

n=0
cat /tmp/lineas.txt | while read -r _; do n=$((n + 1)); done
echo "con tubería:        n=$n"

n=0
while read -r _; do n=$((n + 1)); done < <(cat /tmp/lineas.txt)
echo "con < <(...):       n=$n"

n=0
while read -r _; do n=$((n + 1)); done < /tmp/lineas.txt
echo "con < fichero:      n=$n"

n=0
shopt -s lastpipe
cat /tmp/lineas.txt | while read -r _; do n=$((n + 1)); done
echo "con lastpipe:       n=$n"

echo "--- un hijo no cambia a su padre"
( cd /tmp; export X=1; echo "dentro: $PWD X=$X" )
echo "fuera:  $PWD X=${X-sin definir}"
