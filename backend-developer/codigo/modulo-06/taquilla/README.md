# Taquilla v4

API de venta de entradas para eventos, con Express 5, TypeScript sin compilar y los datos en PostgreSQL 18. Es el proyecto del curso «Backend Developer». Esta versión (módulo 06) parte de la v3 (usuarios, sesión opaca, compras con dueño, roles y endurecimiento) y añade Redis o Valkey: caché del listado de eventos, sesiones en Redis, límites de peticiones compartidos y un worker de BullMQ 6 que envía el correo de confirmación de cada compra.

Versiones (comprobadas el 22 nov 2026): Node 26, PostgreSQL 18, Redis 8.10.3 o Valkey 9.2.0, `redis` (node-redis) 6.3.1, `ioredis` 6.0.0, `bullmq` 6.7.8, `pg` 8.23.1, Express 5.3.0, Zod 4.6.7, pino 10.4.0, pino-http 11.0.0, Helmet 8.3.0, express-rate-limit 8.7.5, cors 2.8.6, cookie-parser 1.4.7, TypeScript 7.0.2.

## Dos Redis

La caché y los contadores se pueden perder (`allkeys-lru`, sin disco); las sesiones y las colas no (`noeviction` y AOF). Dos servidores, sin contenedores:

```bash
redis-server --port 6379 --maxmemory 100mb --maxmemory-policy allkeys-lru --save ""
mkdir redis-datos
redis-server --port 6380 --appendonly yes --appendfsync everysec \
  --maxmemory-policy noeviction --dir ./redis-datos
```

Con Valkey, `valkey-server` con las mismas opciones. Sin `REDIS_URL`, Taquilla funciona como la v3: sesión en PostgreSQL, contadores en memoria y ninguna cola.

## Arrancar

La clave de la base se genera y se guarda en `.env` (que no se sube al repositorio); nada de claves escritas en una orden o en un fichero versionado.

```bash
cp .env.example .env
clave=$(openssl rand -hex 16)
printf 'POSTGRES_PASSWORD=%s\nDATABASE_URL=postgres://postgres:%s@localhost:5432/taquilla\n' "$clave" "$clave" >> .env
printf 'REDIS_URL=redis://localhost:6379\nREDIS_DATOS_URL=redis://localhost:6380\nSESIONES=redis\n' >> .env
docker run -d --name taquilla-pg -p 5432:5432 \
  -e POSTGRES_PASSWORD="$clave" -e POSTGRES_DB=taquilla \
  -v taquilla-datos:/var/lib/postgresql postgres:18
npm install
npm run migrar        # aplica las migraciones/*.sql que falten (la 0006 es de este módulo)
docker exec -i taquilla-pg psql -U postgres -d taquilla < scripts/semilla.sql
read -rs ADMIN_PASSWORD && export ADMIN_PASSWORD   # escribe la contraseña sin que se vea ni quede en el historial
ADMIN_EMAIL=jefa@example.com npm run crear-admin
npm run dev           # la API: node --watch src/server.ts
npm run worker        # en otra terminal: el worker de correos (CORREO_FALLA=0.6 para ver los reintentos)
npm run typecheck     # tsc --noEmit
npm test              # node --test --test-reporter=tap (necesita la base y, para las pruebas de Redis, REDIS_URL y REDIS_DATOS_URL)
```

## Qué hay

- `src/redis.ts`: los dos clientes de node-redis (caché y datos), cada uno con su oyente de `error`.
- `src/cache.ts` y `src/eventos.ts`: cache-aside del listado (TTL de 30 s, clave con versión que sube al crear, cambiar o borrar un evento, `X-Cache`, una recarga por clave y proceso). Si Redis falla, se lee de PostgreSQL.
- `src/auth/`: `password.ts`, `politica.ts`, `usuarios.ts`, `sesiones.ts` (la interfaz `AlmacenDeSesiones` y su versión PostgreSQL), `sesiones-redis.ts` (la versión Redis), `almacen.ts` (elige con `SESIONES`), `middleware.ts`, `rutas.ts` y `limites.ts`.
- `src/auth/almacen-limites.ts`: el `store` de express-rate-limit en Redis, con scripts Lua. Límites: general (300 por minuto y IP), login por cuenta (IP y correo), por IP y por correo, y registro (10 por hora y IP). El login falla cerrado si Redis cae; el general y el registro, abierto.
- `src/colas.ts`, `src/worker.ts`, `src/correo.ts` y `src/trabajos/`: la cola `correos` de BullMQ. `POST /compras` encola `confirmacion-<id>`; el worker (otro proceso) la envía con la fila de `correos_enviados` como marca idempotente, reintenta con espera exponencial y azar, y registra el informe diario con `upsertJobScheduler`. El transporte de correo escribe en el log: no sale ningún correo.
- `src/seguridad.ts`: Helmet, CORS con una lista de orígenes y rechazo de orígenes ajenos en escrituras.
- `migraciones/0005_usuarios_y_sesiones.sql`: `usuarios`, `sesiones`, `compras.usuario_id` y la clave de idempotencia por usuario. `0006_correos_enviados.sql`: la bandeja de salida.
- `test/`: los de la v3 y los de este módulo (`cache`, `sesiones-redis`, `limites-redis`, `limites-correo`, `registro-limite` y `cola`). Los de Redis se saltan si no hay `REDIS_URL`. `test/auth.test.ts` mira la tabla `sesiones` y la cookie `__Host-sid`: importa antes `soporte/sesiones-en-postgres.ts`, que quita `SESIONES` y `COOKIE_SEGURA` del entorno, para que pase con el `.env` del recorrido. Los tests de autorización completos son del módulo 08.
- `scripts/recorrido-*.sh`: el recorrido con `curl` (sesión, BOLA y límite de intentos).
- `scripts/cincuenta.ts`: 50 compras a la vez contra un evento de aforo 10; necesita `COOKIE` con la sesión de un administrador.
- `experimentos/`: los de la v2 (los `.sh` usan el contenedor `taquilla-pg` o el de la variable `PG`) y los tres de este módulo.
- `experimentos/14-cabeceras.ts`, `15-mass-assignment.ts`, `16-bola.ts`: los ejemplos de la clase 04.

## Variables

| Variable | Qué hace |
|---|---|
| `PORT`, `LOG_LEVEL`, `POOL_MAX`, `ESTRATEGIA_COMPRA` | Como en la v2 |
| `DATABASE_URL`, `POSTGRES_PASSWORD` | La base y su clave, generada y solo en `.env` |
| `REDIS_URL` | Redis o Valkey de caché y contadores. Vacío: sin Redis |
| `REDIS_DATOS_URL` | Redis de sesiones y colas. Vacío: el mismo que `REDIS_URL` |
| `SESIONES` | `redis` para guardar las sesiones en Redis; vacío, en PostgreSQL |
| `CORREO_FALLA` | Probabilidad (0 a 1) de que falle un envío, para ver los reintentos |
| `ORIGENES_PERMITIDOS` | Orígenes (con comas) que pueden llamar con la cookie. Vacío: ninguno |
| `TRUST_PROXY` | Cuántos proxies hay delante. Vacío: ninguno |
| `COOKIE_SEGURA` | `false` solo en local sin HTTPS: la cookie pasa de `__Host-sid` a `sid` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Solo para `npm run crear-admin` |

## Los índices y su plan

Medido con `EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)` en una base de un millón de eventos (`scripts/sembrar-grande.sql`, `experimentos/planes.sh`; los scripts usan el contenedor `taquilla-pg` o el de la variable `PG`). Medianas de cinco ejecuciones en una máquina cargada: Experiencia, no Medido. Compara sobre todo las páginas.

| Índice | Consulta | Sin índice | Con índice |
|---|---|---|---|
| `eventos (ciudad, fecha, id)` (`0002`) | `GET /eventos?ciudad=Sevilla`, 20 por página | Parallel Seq Scan, 13.213 páginas, 305 ms | Index Scan, 23 páginas, 1,19 ms |
| `eventos (ciudad, fecha, id)` | Lo mismo con Cádiz (50 filas de un millón) | Con `(fecha, ciudad, id)`: Index Scan con 1.762 páginas (14,7 ms) o, si `ANALYZE` estima 1 fila, Seq Scan con 13.129 (154 ms) | Index Scan, 4 páginas, 0,24 ms |
| `compras (evento_id)` (`0003`) | `JOIN` de eventos con sus compras | Sin él, cada `JOIN` recorre `compras` | Sin medir en millones de filas |
| `eventos USING gin (detalles jsonb_path_ops)` (`0004`) | `detalles @> '{"sorteo": true}'`, 100 filas | Seq Scan, 31.529 páginas, 280 ms | Bitmap Heap Scan, 102 páginas, 4,2 ms |

## Qué cambió respecto a la v3

- `GET /eventos` se sirve de Redis durante 30 s; la compra siempre decide con PostgreSQL. `vendidas` en el listado puede ir hasta 30 s tarde.
- Con `SESIONES=redis`, la sesión vive en Redis (hash `sesion:<id>`, conjunto `sesiones:<usuario>`), con las mismas caducidades de 30 minutos sin uso y 8 horas.
- Límite general por IP, límite de login por correo y límite de registro, con contadores compartidos entre instancias.
- `POST /compras` encola la confirmación y el worker la envía; compra guardada y trabajo perdido (escritura doble) queda abierto: haría falta un outbox.
- `crear-admin`, el `redact` de `set-cookie` y los tests de la v3 siguen igual.

## Qué no hace todavía

Sin recuperación de cuenta ni confirmación del correo del registro por correo (el 409 del registro sigue revelando que un correo existe), sin outbox, sin Compose (módulo 07: el worker pasa a ser un segundo servicio) y sin tests de autorización completos (módulo 08).
