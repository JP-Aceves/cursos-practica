#!/bin/bash
# JSONB en la base «grande»: detalles variados para un millón de eventos, sin índice, con GIN y su tamaño.
cd "$(dirname "$0")"
P() { docker exec "${PG:-taquilla-pg}" psql -U postgres -d grande -X -q -c "$1"; }
Q="SELECT count(*) FROM eventos WHERE detalles @> '{\"accesible\": true, \"edadMinima\": 18}'"
# La migración 0004 ya creó un GIN sobre detalles: se quita para medir sin él.
P "DROP INDEX IF EXISTS eventos_detalles_idx"
P "SELECT setseed(0.42)" >/dev/null
P "UPDATE eventos SET detalles = jsonb_strip_nulls(jsonb_build_object(
  'idiomas', (ARRAY['[\"es\"]', '[\"es\",\"en\"]', '[\"es\",\"en\",\"fr\"]', '[\"it\",\"es\"]'])[1 + id % 4]::jsonb,
  'accesible', CASE WHEN id % 10 < 3 THEN to_jsonb(true) ELSE NULL END,
  'edadMinima', CASE WHEN id % 7 = 0 THEN to_jsonb((ARRAY[12, 16, 18])[1 + id % 3]) ELSE NULL END))"
P "VACUUM ANALYZE eventos"
echo "##### J1. sin índice";  ./plan.sh "$Q"
P "CREATE INDEX eventos_detalles_ops_idx ON eventos USING gin (detalles)"
P "CREATE INDEX eventos_detalles_path_ops_idx ON eventos USING gin (detalles jsonb_path_ops)"
echo "##### tamaños"
P "SELECT relname, pg_size_pretty(pg_relation_size(oid)) AS tamano FROM pg_class WHERE relname LIKE 'eventos_detalles_%' ORDER BY relname"
P "DROP INDEX eventos_detalles_ops_idx"; P "ANALYZE eventos"
echo "##### J2. con jsonb_path_ops";  ./plan.sh "$Q"
P "CREATE INDEX eventos_detalles_ops_idx ON eventos USING gin (detalles)"; P "DROP INDEX eventos_detalles_path_ops_idx"; P "ANALYZE eventos"
echo "##### J3. con jsonb_ops";  ./plan.sh "$Q"
echo FIN3
