#!/usr/bin/env bash
# PIPESTATUS y SIGPIPE: los comandos tal como salen en la clase.
set -o pipefail
yes | head -n1
echo "PIPESTATUS=${PIPESTATUS[*]}"
false | true
echo "${PIPESTATUS[*]}"
echo "${PIPESTATUS[*]}"
