#!/usr/bin/env bash
# Códigos de salida que produce Bash por su cuenta. Cada línea imprime el código.
cd /tmp
printf '#!/bin/sh\necho hola\n' > sin-permiso.sh
./sin-permiso.sh 2>/dev/null;               echo "sin permiso de ejecución: $?"
programa-que-no-existe 2>/dev/null;         echo "orden inexistente:        $?"
cd /no/existe 2>/dev/null;                  echo "cd a una ruta que no hay: $?"
cd -z 2>/dev/null;                          echo "cd con opción inválida:   $?"
bash -c 'kill -INT $$';                     echo "muerto por SIGINT (2):    $?"
{ bash -c 'kill -KILL $$'; } 2>/dev/null;   echo "muerto por SIGKILL (9):   $?"
{ bash -c 'kill -TERM $$'; } 2>/dev/null;   echo "muerto por SIGTERM (15):  $?"
bash -c 'exit 300';                         echo "exit 300:                 $?"
true; false;                                echo "false:                    $?"
ls /no/existe 2>/dev/null;                  echo "ls de lo que no hay:      $?"
grep -q zzz /etc/hostname;                  echo "grep sin coincidencias:   $?"
