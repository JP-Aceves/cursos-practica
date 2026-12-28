#!/usr/bin/env bash
# Comprueba con «kubectl auth can-i» lo que puede hacer el ServiceAccount de cada equipo.
# Uso: probar.sh
A=system:serviceaccount:equipo-a:desplegador
# $1 son dos palabras (verbo y recurso): va sin comillas a propósito.
# shellcheck disable=SC2086
puede() { printf '%-52s' "$1 (en $2):"; kubectl auth can-i $1 -n "$2" --as="$A"; }
puede "create deployments" equipo-a
puede "delete pods" equipo-a
puede "get secrets" equipo-a
puede "create deployments" equipo-b
puede "list pods" equipo-b
puede "get secrets" equipo-b
