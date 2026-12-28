#!/bin/sh
# Una base principal (5433) y una copia (5434) que la sigue.
set -e
docker rm -f huerta-principal huerta-copia >/dev/null 2>&1 || true
docker network create huerta-red >/dev/null 2>&1 || true
docker run -d --name huerta-principal --network huerta-red -p 5433:5432 \
  -e POSTGRES_USER=huerta -e POSTGRES_PASSWORD=huerta -e POSTGRES_HOST_AUTH_METHOD=trust postgres:18-alpine >/dev/null
until docker exec huerta-principal pg_isready -h localhost -U huerta -q; do sleep 0.5; done
docker exec huerta-principal sh -c 'echo "host replication all all trust" >> "$PGDATA/pg_hba.conf"'
docker exec huerta-principal psql -qU huerta -c "select pg_reload_conf()" >/dev/null
docker run -d --name huerta-copia --network huerta-red -p 5434:5432 --user postgres postgres:18-alpine sh -c '
  pg_basebackup -h huerta-principal -U huerta -D /tmp/datos -R -X stream &&
  echo "primary_conninfo = '"'"'host=huerta-principal user=huerta application_name=copia'"'"'" >> /tmp/datos/postgresql.auto.conf &&
  exec postgres -D /tmp/datos -c listen_addresses="*"' >/dev/null
until docker exec huerta-copia pg_isready -h localhost -U huerta -q; do sleep 0.5; done
docker exec huerta-principal psql -qU huerta -c "select application_name, state from pg_stat_replication"
