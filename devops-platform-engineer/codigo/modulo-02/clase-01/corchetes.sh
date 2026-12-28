#!/usr/bin/env bash
# [ ] frente a [[ ]]: lo que cambia cuando la variable tiene espacios o está vacía.
nombre="mis fotos"
vacia=""

echo "--- [ ] con una variable con espacios, sin comillas"
[ $nombre = "mis fotos" ]; echo "código: $?"

echo "--- [[ ]] con la misma variable"
[[ $nombre = "mis fotos" ]]; echo "código: $?"

echo "--- [ -n \$vacia ] sin comillas: ¿está vacía?"
[ -n $vacia ]; echo "código: $? (cierto, aunque está vacía)"
[ -n "$vacia" ]; echo "con comillas: $?"
[[ -n $vacia ]]; echo "con [[ ]]: $?"

echo "--- patrón y expresión regular, solo en [[ ]]"
f="informe-2026.log"
[[ $f == *.log ]];                      echo "patrón *.log: $?"
[[ $f == "*.log" ]];                    echo "texto literal *.log (entre comillas): $?"
[[ $f =~ ^informe-([0-9]{4})\.log$ ]];  echo "regex: $? año=${BASH_REMATCH[1]}"

echo "--- y/o dentro de la prueba"
[[ -f /etc/hostname && -r /etc/hostname ]]; echo "dos pruebas con &&: $?"
(( 3 > 2 )); echo "aritmética (( 3 > 2 )): $?"
