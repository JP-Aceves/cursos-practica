#!/usr/bin/env bash
# Ejercicio 2. Siempre con echo delante de rm, y en un contenedor desechable.
echo "--- 1. el script con el fallo"
DIR=/tmp/prueba // limpiar
echo "DIR vale: '${DIR-<sin definir>}'"
echo rm -rf $DIR/*

echo "--- 2. con set -u"
( set -u; DIR=/tmp/prueba // limpiar 2>/dev/null; echo rm -rf $DIR/* ); echo "código: $?"

echo "--- 3. con \${DIR:?}"
( DIR=/tmp/prueba // limpiar 2>/dev/null; echo rm -rf "${DIR:?}"/* ); echo "código: $?"

echo "--- 4. como debió escribirse"
DIR=/tmp/prueba
echo rm -rf "${DIR:?}"/*
