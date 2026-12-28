# Taquilla v6

API de venta de entradas para eventos, con Express 5, TypeScript sin compilar, PostgreSQL 18 y Redis. Es el proyecto del curso «Backend Developer». Esta versión (módulo 08) parte de la v5 (la del módulo 07) y cambia cómo se prueba: Vitest 5 con Supertest, PostgreSQL 18 y Redis 8 de verdad con Testcontainers, nock con la red cerrada, cobertura con umbral y un workflow que corre los tests en cada pull request.

Versiones (comprobadas el 22 nov 2026): Node 26, PostgreSQL 18, Redis 8, Vitest 5, Supertest 7, Testcontainers 12, nock 15, actionlint 1.7.12 y las del módulo 07.

## Probarla

```bash
npm ci
npm test                 # vitest run: arranca PostgreSQL y Redis en contenedores, hace falta Docker
npm run test:cov         # lo mismo con cobertura; falla por debajo del umbral de líneas (70 %)
npx tsc --noEmit         # los tipos, que Node no comprueba
```

## Cómo están montados los tests

- `vitest.config.ts`: dónde están los tests, el arranque global, el de cada fichero y la cobertura.
- `soporte/global.ts` (una vez por ejecución): arranca `postgres:18` y `redis:8` con Testcontainers, aplica las migraciones con `scripts/migrar.ts` en una base «plantilla» y pasa las direcciones a los ficheros con `provide`.
- `soporte/entorno.ts` (antes de cada fichero): crea una base de PostgreSQL copiada de la plantilla y reserva una de las 16 bases de Redis; vacía las dos antes de cada test; cierra la red con nock (solo `127.0.0.1` pasa); quita `SESIONES` y `COOKIE_SEGURA` del entorno (`soporte/sesiones-en-postgres.ts`).
- `soporte/ayuda.ts`: la app sin puerto para Supertest, usuarios de prueba, sesiones y eventos.
- `test/`: 110 tests en 22 ficheros. `experimentos/`: los de las clases del módulo (el arranque, la limpieza de la base, nock con `fetch`, los tests inestables, la cobertura que engaña).
- `.github/workflows/tests.yml`: tipos y tests con cobertura en cada pull request; la imagen del módulo 07 solo se construye si pasan. Validado con actionlint; no se ha ejecutado en GitHub.

## Qué cambia respecto a la v5

- Los tests pasan de `node:test` a Vitest. Cada uno monta su estado (ya no hay estado que dure entre tests) y ya no se salta ninguno por falta de `DATABASE_URL` o `REDIS_URL`.
- `src/correo-http.ts`: el transporte de correo por HTTP (`CORREO_URL`, `CORREO_TOKEN`), que el worker usa si está la variable. Es el servicio externo que simula nock.
- `compose.yaml`: el worker recibe `CORREO_URL` (vacía por defecto) y el secreto `correo_token`; `scripts/generar-secretos.sh` crea `secretos/correo_token` vacío; `despliegue/tarea-worker.json` lleva `CORREO_URL` y `CORREO_TOKEN`.
- Los de autorización de dos usuarios del módulo 05 se completan en `test/autorizacion.test.ts`.
- `openapi.yaml` pasa a la versión 4.0.0 (cambio del módulo 06).

## Levantarla con Compose (como en la v5)

```bash
./scripts/generar-secretos.sh          # crea secretos/db_password, secretos/database_url y secretos/correo_token vacío (una vez)
docker compose up --build -d --wait    # api, worker, db, redis-cache y redis-datos
docker compose run --rm api node scripts/migrar.ts
docker compose exec -T db psql -U postgres -d taquilla < scripts/semilla.sql
scripts/recorrido-compose.sh           # registro, login, una compra y el correo en el log del worker
docker compose down                    # con -v, también borra los volúmenes
```

La API queda en `http://localhost:3000`. Solo se publica la API y en `127.0.0.1`.

## Lo que cambia en el módulo 03 de DevOps Platform Engineer

- `Dockerfile`: base `node:26-slim` fijada por digest (`ARG BASE`), `USER 1000:1000` numérico, el `entrypoint.sh` del módulo 02 y el código copiado sin `--chown`: es de root y el proceso solo lo lee.
- `compose.yaml`: sin `develop: watch`, que sincroniza `src/` dentro del contenedor y necesita escribir donde la imagen ya no deja. Para desarrollar, `npm run dev` fuera de Docker.
- `docker-bake.hcl` y `plataforma/`: construir para amd64 y arm64, publicar en el registro propio, escanear con Trivy, firmar con cosign y verificar (`plataforma/verificar.sh`). `plataforma/digest.txt` cambia en cada build.

## Lo que trajo la v5 (módulo 07)

- `Dockerfile`: tres etapas sobre `node:26-slim` (`deps`, `comprobar` y `runner`), usuario `node`, `CMD` en forma exec. `docker build --target runner` da la imagen que se publica; `--target comprobar` ejecuta `tsc --noEmit`.
- `.dockerignore`: deja fuera `node_modules`, `.env`, `secretos` y lo que no hace falta.
- `compose.yaml`: cinco servicios con healthchecks, `depends_on` con `service_healthy`, un `stop_grace_period` de 30 s para el worker, dos volúmenes con nombre y dos secretos (tres desde la v6, con `correo_token`).
- `src/config.ts`: `secreto(nombre)` lee la variable `NOMBRE` o, si existe, el fichero que indique `NOMBRE_FILE`. `db.ts` y `redis.ts` lo usan.
- `scripts/salud.ts` (healthcheck de la API), `scripts/generar-secretos.sh` y `scripts/recorrido-compose.sh`.
- El workflow de la imagen (en la v6, el trabajo `imagen` de `.github/workflows/tests.yml`): construye en cada pull request, escanea con Trivy y publica en `ghcr.io` al crear una release.
- `despliegue/tarea-api.json` y `tarea-worker.json`: definiciones de tarea de ECS con Fargate. Solo se comprobó que son JSON válido; no se registraron en ninguna cuenta.
- `experimentos/01-` a `08-` de la carpeta `experimentos/` del módulo (en `codigo/modulo-07/experimentos/`) y `experimentos/40-` a `44-` de esta carpeta: los de las clases 01 a 03. Se lanzan con la carpeta de Taquilla como argumento.
- `test/config.test.ts`: la función `secreto()`. En total, 53 tests con `node:test`.

## Variables

Como en la v4, más:

| Variable | Qué hace |
|---|---|
| `DATABASE_URL_FILE` | Ruta del fichero con la URL de la base; si existe, manda sobre `DATABASE_URL` |
| `REDIS_URL_FILE`, `REDIS_DATOS_URL_FILE` | Lo mismo para los dos Redis |
| `CORREO_URL`, `CORREO_TOKEN` (o `CORREO_TOKEN_FILE`) | Si hay `CORREO_URL`, el worker envía los correos por HTTP; si no, solo los escribe en el log. En Compose, `CORREO_URL` se toma del entorno de quien lanza `docker compose` (vacía por defecto) y el token es el secreto `secretos/correo_token`; en ECS, `tarea-worker.json` lleva los dos |

## Qué no hace

No hay outbox, ni segundo factor, ni despliegue real: la clase 04 del módulo 07 describe ECS desde la documentación y no se creó nada en AWS. Tampoco hay tests del worker como proceso (`src/worker.ts`) ni del arranque (`src/server.ts`): quedan fuera de la cobertura. Los tests de autorización de dos usuarios están en `test/autorizacion.test.ts`.
