#!/bin/bash
# Los planes de la clase 03, uno detrás de otro, en la base «grande» (un millón de eventos).
# Antes: docker exec ... psql -c "CREATE DATABASE grande", aplicar las migraciones y scripts/sembrar-grande.sql.
cd "$(dirname "$0")"
P() { docker exec "${PG:-taquilla-pg}" psql -U postgres -d grande -X -q -c "$1"; }
SEV="SELECT id, nombre, fecha FROM eventos WHERE ciudad = 'Sevilla' AND fecha >= '2027-09-01T00:00:00Z' ORDER BY fecha, id LIMIT 20"
CAD="SELECT id, nombre, fecha FROM eventos WHERE ciudad = 'Cádiz' AND fecha >= '2026-01-01T00:00:00Z' ORDER BY fecha, id LIMIT 20"
paso() { echo; echo "##### $1"; }
# La migración 0002 ya creó el índice de la lista: se quita para medir sin él.
P "DROP INDEX IF EXISTS eventos_ciudad_fecha_id_idx"; P "ANALYZE eventos"

paso "A. sin índice, Sevilla";                         ./plan.sh "$SEV"
P "CREATE INDEX eventos_ciudad_fecha_id_idx ON eventos (ciudad, fecha, id)"; P "ANALYZE eventos"
paso "B1. (ciudad, fecha, id), Sevilla";               ./plan.sh "$SEV"
paso "B2. (ciudad, fecha, id), Cádiz";                 ./plan.sh "$CAD"
P "DROP INDEX eventos_ciudad_fecha_id_idx"; P "CREATE INDEX eventos_fecha_ciudad_id_idx ON eventos (fecha, ciudad, id)"; P "ANALYZE eventos"
paso "C1. (fecha, ciudad, id), Sevilla";               ./plan.sh "$SEV"
paso "C2. (fecha, ciudad, id), Cádiz";                 ./plan.sh "$CAD"
P "DROP INDEX eventos_fecha_ciudad_id_idx"; P "CREATE INDEX eventos_ciudad_fecha_id_idx ON eventos (ciudad, fecha, id)"; P "ANALYZE eventos"
paso "D1. OFFSET 29999";  ./plan.sh "SELECT id, nombre, fecha FROM eventos WHERE ciudad = 'Sevilla' AND fecha >= '2027-09-01T00:00:00Z' ORDER BY fecha, id OFFSET 29999 LIMIT 20"
FILA=$(docker exec "${PG:-taquilla-pg}" psql -U postgres -d grande -X -A -t -c "SELECT to_char(fecha AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"') || '|' || id FROM eventos WHERE ciudad='Sevilla' AND fecha >= '2027-09-01T00:00:00Z' ORDER BY fecha, id OFFSET 29999 LIMIT 1")
paso "D2. cursor (fecha, id) = $FILA"
./plan.sh "SELECT id, nombre, fecha FROM eventos WHERE ciudad = 'Sevilla' AND fecha >= '2027-09-01T00:00:00Z' AND (fecha, id) > ('${FILA%|*}'::timestamptz, ${FILA#*|}) ORDER BY fecha, id LIMIT 20"
paso "E1. lower(nombre) sin índice";  ./plan.sh "SELECT id FROM eventos WHERE lower(nombre) = 'evento 123456'"
P "CREATE INDEX eventos_nombre_lower_idx ON eventos (lower(nombre))"; P "ANALYZE eventos"
paso "E2. lower(nombre) con índice de expresión";  ./plan.sh "SELECT id FROM eventos WHERE lower(nombre) = 'evento 123456'"
paso "E3. sin lower()";  ./plan.sh "SELECT id FROM eventos WHERE nombre = 'Evento 123456'"
P "UPDATE eventos SET vendidas = aforo WHERE id % 10 <> 0"; P "VACUUM ANALYZE eventos"
P "CREATE INDEX eventos_fecha_idx ON eventos (fecha)"
paso "F1. con plazas, índice completo (fecha)";  ./plan.sh "SELECT id, fecha FROM eventos WHERE vendidas < aforo AND fecha >= '2027-06-01T00:00:00Z' ORDER BY fecha LIMIT 20"
P "CREATE INDEX eventos_con_plazas_idx ON eventos (fecha) WHERE vendidas < aforo"; P "ANALYZE eventos"
paso "F2. con plazas, índice parcial";  ./plan.sh "SELECT id, fecha FROM eventos WHERE vendidas < aforo AND fecha >= '2027-06-01T00:00:00Z' ORDER BY fecha LIMIT 20"
paso "tamaños"; P "SELECT relname, pg_size_pretty(pg_relation_size(oid)) AS tamano FROM pg_class WHERE relname IN ('eventos_fecha_idx','eventos_con_plazas_idx','eventos_ciudad_fecha_id_idx','eventos_nombre_lower_idx') ORDER BY 1"
QC="SELECT nombre, fecha FROM eventos WHERE ciudad = 'Sevilla' AND fecha >= '2027-09-01T00:00:00Z' ORDER BY fecha LIMIT 20"
P "DROP INDEX eventos_ciudad_fecha_id_idx"; P "CREATE INDEX eventos_ciudad_fecha_idx ON eventos (ciudad, fecha)"; P "VACUUM ANALYZE eventos"
paso "G1. cobertura: sin INCLUDE";  ./plan.sh "$QC"
P "CREATE INDEX eventos_cobertura_idx ON eventos (ciudad, fecha) INCLUDE (nombre)"; P "DROP INDEX eventos_ciudad_fecha_idx"; P "VACUUM ANALYZE eventos"
paso "G2. cobertura: con INCLUDE (nombre)";  ./plan.sh "$QC"
echo; echo FIN
