#!/bin/sh
cp -r /app /work && cd /work
echo "=== npm install semver"; npm install semver 2>&1 | grep -v "^npm notice"
echo "=== package.json"; cat package.json
echo "=== archivos"; ls
echo "=== npm ls"; npm ls
echo "=== lockfile (resumen)"; head -c 400 package-lock.json; echo
echo "=== npm ci"; npm ci 2>&1 | grep -v "^npm notice"
echo "=== cambio en package.json sin actualizar el lock"
sed -i 's/"semver": "[^"]*"/"semver": "^6.0.0"/' package.json
grep semver package.json
npm ci 2>&1 | grep -v "^npm notice" | head -12; echo "salida=$?"
