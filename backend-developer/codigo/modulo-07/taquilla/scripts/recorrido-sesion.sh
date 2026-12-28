#!/usr/bin/env bash
# Registro, login con cookie, /auth/yo y logout, con curl. URL=http://localhost:3000 por defecto.
URL=${URL:-http://localhost:3000}
J='content-type: application/json'
rm -f /tmp/jar-ana.txt
echo '--- registro con una contraseña corta'
curl -s "$URL/auth/registro" -H "$J" -d '{"email":"ana@example.com","contrasena":"corta"}'; echo
echo '--- registro'
curl -s -w '\n%{http_code}\n' "$URL/auth/registro" -H "$J" -d '{"email":"Ana@Example.com","contrasena":"el tren sale del anden dos"}'
echo '--- login (solo estas cabeceras)'
curl -si -c /tmp/jar-ana.txt "$URL/auth/login" -H "$J" \
  -d '{"email":"ana@example.com","contrasena":"el tren sale del anden dos"}' | grep -iE '^(HTTP|set-cookie|\{)'
echo; echo '--- /auth/yo con y sin cookie'
curl -s -b /tmp/jar-ana.txt "$URL/auth/yo"; echo
curl -s "$URL/auth/yo"; echo
echo '--- logout, y la misma cookie otra vez'
curl -s -o /dev/null -w '%{http_code}\n' -X POST -b /tmp/jar-ana.txt "$URL/auth/logout"
curl -s -o /dev/null -w '%{http_code}\n' -b /tmp/jar-ana.txt "$URL/auth/yo"
echo '--- una escritura desde un origen ajeno (CSRF)'
curl -s -c /tmp/jar-ana.txt "$URL/auth/login" -H "$J" \
  -d '{"email":"ana@example.com","contrasena":"el tren sale del anden dos"}' >/dev/null
curl -s -w '\n%{http_code}\n' -X POST "$URL/auth/logout" \
  -H 'Origin: https://malo.example' -b /tmp/jar-ana.txt
