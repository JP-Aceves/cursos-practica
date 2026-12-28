#!/bin/bash
# Una clave rara en detalles (cien eventos de un millón): ahí el índice GIN sí cambia el plan. Base «grande».
cd "$(dirname "$0")"
P() { docker exec "${PG:-taquilla-pg}" psql -U postgres -d grande -X -q -c "$1"; }
Q="SELECT count(*) FROM eventos WHERE detalles @> '{\"sorteo\": true}'"
P "DROP INDEX IF EXISTS eventos_detalles_idx"; P "DROP INDEX IF EXISTS eventos_detalles_ops_idx"; P "DROP INDEX IF EXISTS eventos_detalles_path_ops_idx"
P "UPDATE eventos SET detalles = detalles || '{\"sorteo\": true}' WHERE id % 10000 = 0"
P "VACUUM ANALYZE eventos"
echo "##### K1. clave rara, sin índice";  ./plan.sh "$Q"
P "CREATE INDEX eventos_detalles_idx ON eventos USING gin (detalles jsonb_path_ops)"; P "ANALYZE eventos"
echo "##### K2. clave rara, con GIN jsonb_path_ops";  ./plan.sh "$Q"
echo FIN4
