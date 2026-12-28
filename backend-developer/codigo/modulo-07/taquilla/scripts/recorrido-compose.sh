#!/usr/bin/env bash
# Con Compose arriba, las migraciones aplicadas y los eventos de ejemplo cargados (scripts/semilla.sql):
# el listado, registro, login, una compra y el correo del worker.
# URL=http://localhost:3000 por defecto.
URL=${URL:-http://localhost:3000}
J='content-type: application/json'
rm -f /tmp/jar-compose.txt
echo '--- el listado dos veces: X-Cache'
for i in 1 2; do curl -s -o /dev/null -D - "$URL/eventos?ciudad=Sevilla" | grep -i '^x-cache'; done
echo '--- registro y login'
curl -s -o /dev/null -w '%{http_code}\n' "$URL/auth/registro" -H "$J" \
  -d '{"email":"ana@example.com","contrasena":"el tren sale del anden dos"}'
curl -s -o /dev/null -w '%{http_code}\n' -c /tmp/jar-compose.txt "$URL/auth/login" -H "$J" \
  -d '{"email":"ana@example.com","contrasena":"el tren sale del anden dos"}'
echo '--- una compra'
curl -s -w '\n%{http_code}\n' -b /tmp/jar-compose.txt "$URL/compras" -H "$J" \
  -H 'Idempotency-Key: compose-0001' -d '{"eventoId":1,"cantidad":2}'
sleep 2
echo '--- lo que escribió el worker'
docker compose logs worker --no-log-prefix --since 30s | grep -E 'correo_enviado|confirmacion'
