#!/usr/bin/env bash
# Dos usuarios: Beto intenta tocar la compra de Ana. Necesita el administrador creado y la semilla aplicada.
URL=${URL:-http://localhost:3000}
J='content-type: application/json'
rm -f /tmp/jar-ana.txt /tmp/jar-beto.txt
for u in "ana@example.com|el tren sale del anden dos" "beto@example.com|el beto toma el tren tarde"; do
  curl -s "$URL/auth/registro" -H "$J" -d "{\"email\":\"${u%%|*}\",\"contrasena\":\"${u##*|}\"}" >/dev/null
done
curl -s -c /tmp/jar-ana.txt "$URL/auth/login" -H "$J" -d '{"email":"ana@example.com","contrasena":"el tren sale del anden dos"}' >/dev/null
curl -s -c /tmp/jar-beto.txt "$URL/auth/login" -H "$J" -d '{"email":"beto@example.com","contrasena":"el beto toma el tren tarde"}' >/dev/null
echo '--- Ana compra dos entradas'
curl -s -b /tmp/jar-ana.txt "$URL/compras" -H "$J" -H 'Idempotency-Key: ana-compra-0001' -d '{"eventoId":1,"cantidad":2}' | tee /tmp/compra-ana.json; echo
ID=$(sed -E 's/.*"id":"([^"]+)".*/\1/' /tmp/compra-ana.json)
echo '--- Beto pide la compra de Ana, y una que no existe'
curl -s -w ' %{http_code}\n' -b /tmp/jar-beto.txt "$URL/compras/$ID"
curl -s -w ' %{http_code}\n' -b /tmp/jar-beto.txt "$URL/compras/019aaaaa-aaaa-7aaa-8aaa-aaaaaaaaaaaa"
echo '--- Beto intenta cambiarla y borrarla'
curl -s -o /dev/null -w '%{http_code}\n' -X PATCH -b /tmp/jar-beto.txt "$URL/compras/$ID" -H "$J" -d '{"email":"beto@example.com"}'
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE -b /tmp/jar-beto.txt "$URL/compras/$ID"
echo '--- Ana intenta colar usuarioId y totalCentimos'
curl -s -w ' %{http_code}\n' -X PATCH -b /tmp/jar-ana.txt "$URL/compras/$ID" -H "$J" -d '{"email":"ana@example.com","usuarioId":"x","totalCentimos":1}'
echo '--- Beto, sin ser admin, crea un evento'
curl -s -o /dev/null -w '%{http_code}\n' -b /tmp/jar-beto.txt "$URL/eventos" -H "$J" -d '{}'
