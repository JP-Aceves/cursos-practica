#!/usr/bin/env bash
# Ejercicio 6: dos lanzamientos seguidos de lento.sh bajo flock -n -E 75.
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1
lock=/var/lib/prueba.lock
flock -n -E 75 "$lock" ./lento.sh &
sleep 1
flock -n -E 75 "$lock" ./lento.sh
echo "segundo: salió con $?"
wait $!
echo "primero: salió con $?"
flock -n "$lock" sleep 3 &
sleep 1
flock -n "$lock" true
echo "sin -E, el cierre ocupado también sale con 1: $?"
wait $!
flock -n -E 75 "$lock" bash -c 'exit 3'
echo "con -E, el código del comando pasa: $?"
