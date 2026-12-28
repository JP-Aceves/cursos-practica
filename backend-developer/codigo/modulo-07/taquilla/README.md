# Taquilla v5

API de venta de entradas para eventos, con Express 5, TypeScript sin compilar, PostgreSQL 18 y Redis. Es el proyecto del curso «Backend Developer». Esta versión (módulo 07) parte de la v4 (la del módulo 06) y añade lo que hace falta para desplegarla: un Dockerfile de producción, un `compose.yaml` con la API, el worker, PostgreSQL y los dos Redis, secretos de Compose, un workflow que construye y publica la imagen y las definiciones de tarea para Amazon ECS.

Versiones (comprobadas el 22 nov 2026): Node 26, PostgreSQL 18, Redis 8, Docker Engine 29.8.0, Compose v5.5.1, Trivy 0.76.2, actionlint 1.7.12 y las del módulo 06.

## Levantarla con Compose

```bash
./scripts/generar-secretos.sh          # crea secretos/db_password y secretos/database_url (una vez; carpeta 700)
docker compose up --build -d --wait    # api, worker, db, redis-cache y redis-datos
docker compose run --rm api node scripts/migrar.ts
docker compose exec -T db psql -U postgres -d taquilla < scripts/semilla.sql
scripts/recorrido-compose.sh           # registro, login, una compra y el correo en el log del worker
docker compose watch                   # desarrollo: sync+restart de src y rebuild de package.json
docker compose down                    # con -v, también borra los volúmenes
```

La API queda en `http://localhost:3000`. Solo se publica la API y en `127.0.0.1`.

## Qué hay de nuevo

- `Dockerfile`: tres etapas sobre `node:26-slim` (`deps`, `comprobar` y `runner`), usuario `node`, `CMD` en forma exec. `docker build --target runner` da la imagen que se publica; `--target comprobar` ejecuta `tsc --noEmit`.
- `.dockerignore`: deja fuera `node_modules`, `.env`, `secretos` y lo que no hace falta.
- `compose.yaml`: cinco servicios con healthchecks, `depends_on` con `service_healthy`, un `stop_grace_period` de 30 s para el worker, dos volúmenes con nombre y dos secretos.
- `src/config.ts`: `secreto(nombre)` lee la variable `NOMBRE` o, si existe, el fichero que indique `NOMBRE_FILE`. `db.ts` y `redis.ts` lo usan.
- `scripts/salud.ts` (healthcheck de la API), `scripts/generar-secretos.sh` y `scripts/recorrido-compose.sh`.
- `.github/workflows/imagen.yml`: construye en cada pull request, escanea con Trivy y publica en `ghcr.io` al crear una release. Validado con actionlint; no se ha ejecutado en GitHub.
- `despliegue/tarea-api.json` y `tarea-worker.json`: definiciones de tarea de ECS con Fargate. Solo se comprobó que son JSON válido; no se registraron en ninguna cuenta.
- `experimentos/01-` a `08-` de la carpeta `experimentos/` del módulo (en `codigo/modulo-07/experimentos/`) y `experimentos/40-` a `44-` de esta carpeta: los de las clases 01 a 03. Se lanzan con la carpeta de Taquilla como argumento.
- `test/config.test.ts`: la función `secreto()`. En total 53 tests (`npm test`).
- `test/auth.test.ts` mira la tabla `sesiones` y la cookie `__Host-sid`: importa antes `soporte/sesiones-en-postgres.ts`, que quita `SESIONES` y `COOKIE_SEGURA` del entorno, para que pase también con `SESIONES=redis` (el entorno de Compose y el `.env` del módulo 06).

## Variables

Como en la v4, más:

| Variable | Qué hace |
|---|---|
| `DATABASE_URL_FILE` | Ruta del fichero con la URL de la base; si existe, manda sobre `DATABASE_URL` |
| `REDIS_URL_FILE`, `REDIS_DATOS_URL_FILE` | Lo mismo para los dos Redis |

## Qué no hace

No hay outbox, ni segundo factor, ni despliegue real: la clase 04 describe ECS desde la documentación y no se creó nada en AWS. Los tests de autorización completos son del módulo 08.
