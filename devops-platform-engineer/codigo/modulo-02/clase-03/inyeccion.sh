#!/usr/bin/env bash
# Pegar el dato dentro del filtro de jq: lo mismo que pegarlo dentro de un sh -c.
f=eventos.json
ciudad='x" or true or "'
echo '--- pegado en el filtro (MAL): devuelve todos los eventos'
jq -r ".items[] | select(.ciudad == \"$ciudad\") | .nombre" "$f" | wc -l
echo '--- con --arg (BIEN)'
jq -r --arg c "$ciudad" '.items[] | select(.ciudad == $c) | .nombre' "$f" | wc -l
echo '--- una comilla sola rompe el filtro pegado'
jq -r ".items[] | select(.ciudad == \"O\"Brien\") | .nombre" "$f"; echo "código: $?"
