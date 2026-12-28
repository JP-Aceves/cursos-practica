#!/usr/bin/env bash
# Ejercicio 5: jq con -r y -e sobre la respuesta de GET /eventos de Taquilla.
f=eventos.json
echo '--- los datos: nombre y ciudad de los tres primeros'
jq -c '.items[:3][] | {nombre, ciudad}' "$f"
echo '--- -r: texto sin comillas, separado por tabuladores'
jq -r '.items[] | "\(.id)\t\(.nombre)"' "$f" | head -3
echo '--- --arg: el filtro entre comillas simples y el dato por fuera'
ciudad=Sevilla
jq -r --arg c "$ciudad" '.items[] | select(.ciudad == $c) | .nombre' "$f"
echo '--- -e: el código de salida según el último resultado'
jq -e --arg c "Sevilla" '.items[] | select(.ciudad == $c) | .nombre' "$f" >/dev/null; echo "hay eventos en Sevilla: $?"
jq -e --arg c "Oslo" '.items[] | select(.ciudad == $c) | .nombre' "$f" >/dev/null; echo "no hay ninguno en Oslo: $?"
jq -e '.items[0].estado == "agotado"' "$f" >/dev/null; echo "el último resultado es false: $?"
jq -e '.items[0].noexiste' "$f" >/dev/null; echo "el último resultado es null: $?"
echo '--- un jq que falla por JSON roto'
echo '{roto' | jq -e . >/dev/null 2>&1; echo "JSON inválido: $?"
echo '--- agrupar y sumar'
jq -c '[.items[] | .ciudad] | group_by(.) | map({ciudad: .[0], eventos: length})' "$f"
jq '[.items[].aforo] | add' "$f"
echo '--- @tsv, @csv y @sh'
jq -r '.items[:2][] | [.id, .nombre, .precioCentimos] | @csv' "$f"
jq -r '.items[:2][] | [.id, .nombre] | @tsv' "$f"
jq -r '.items[:2][] | .nombre | @sh' "$f"
echo '--- -n y -c: construir JSON sin entrada'
jq -nc --arg servicio "api" --argjson ok true --argjson ms 12 '{servicio: $servicio, ok: $ok, ms: $ms}'
