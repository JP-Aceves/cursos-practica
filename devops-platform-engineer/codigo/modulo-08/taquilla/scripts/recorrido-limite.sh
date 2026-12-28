#!/usr/bin/env bash
# Doce logins fallidos seguidos contra la misma cuenta: del 11 en adelante, 429.
URL=${URL:-http://localhost:3000}
for i in $(seq 1 12); do
  curl -s -o /dev/null -w "$i %{http_code}\n" "$URL/auth/login" \
    -H 'content-type: application/json' -d '{"email":"ana@example.com","contrasena":"mal"}'
done
curl -si "$URL/auth/login" -H 'content-type: application/json' -d '{"email":"ana@example.com","contrasena":"mal"}' \
  | grep -iE '^(HTTP|ratelimit|retry-after|\{)'
