# Taquilla v2

API de venta de entradas para eventos, con Express 5, TypeScript sin compilar y los datos en PostgreSQL 18 a través de `pg`. Es el proyecto del curso «Backend Developer»; el módulo 05 le añade usuarios y pedidos protegidos.

Versiones (comprobadas el 22 nov 2026): Node 26, PostgreSQL 18, `pg` 8.23.1, Express 5.3.0, Zod 4.6.7, pino 10.4.0, pino-http 11.0.0, TypeScript 7.0.2.

## Arrancar

```bash
docker run -d --name taquilla-pg -p 5432:5432 \
  -e POSTGRES_PASSWORD=taquilla -e POSTGRES_DB=taquilla \
  -v taquilla-datos:/var/lib/postgresql postgres:18
npm install
cp .env.example .env
npm run migrar        # aplica las migraciones/*.sql que falten
docker exec -i taquilla-pg psql -U postgres -d taquilla < scripts/semilla.sql
npm run dev           # node --watch src/server.ts
npm run typecheck     # tsc --noEmit
npm test              # node --test --test-reporter=tap
```

## Qué hay

- `migraciones/`: el esquema, versionado. `scripts/migrar.ts` aplica en orden las que la base no tiene, con un bloqueo para que dos instancias no migren a la vez.
- `src/db.ts`: el pool. `src/transaccion.ts`: `enTransaccion`. `src/reintento.ts`: `conReintento`. `src/errores-sql.ts`: de SQLSTATE a 409, 422 y 503.
- `src/compra.ts`: la compra con cuatro estrategias (`ESTRATEGIA_COMPRA`); en producción solo vale `bloqueo`.
- `experimentos/`: los ejemplos de las clases, con `node experimentos/NN-nombre.ts` (los `.sh` y `.sql` miden sobre una base de un millón de eventos).
- `scripts/cincuenta.ts`: 50 compras a la vez contra un evento de aforo 10; nunca se venden más de 10.
- `openapi.yaml` y `bruno/`: el contrato, con `ciudad`, `detalles` y los filtros nuevos. El `ETag` de la prueba 304 es el del evento 1 recién sembrado.

## Variables

| Variable | Qué hace |
|---|---|
| `PORT` | Puerto (3000) |
| `LOG_LEVEL` | Nivel de pino (`info`) |
| `DATABASE_URL` | Cadena de conexión de PostgreSQL |
| `POOL_MAX` | Conexiones del pool (10) |
| `ESTRATEGIA_COMPRA` | `bloqueo` (por defecto), `atomica`, `serializable` o `ingenua` (solo para ver el fallo) |

## Los índices y su plan

Medido con `EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)` en una base de un millón de eventos (`scripts/sembrar-grande.sql`, `experimentos/planes.sh`; los scripts usan el contenedor `taquilla-pg` o el de la variable `PG`). Medianas de cinco ejecuciones en una máquina cargada: Experiencia, no Medido. Compara sobre todo las páginas.

| Índice | Consulta | Sin índice | Con índice |
|---|---|---|---|
| `eventos (ciudad, fecha, id)` (`0002`) | `GET /eventos?ciudad=Sevilla`, 20 por página | Parallel Seq Scan, 13.213 páginas, 305 ms | Index Scan, 23 páginas, 1,19 ms |
| `eventos (ciudad, fecha, id)` | Lo mismo con Cádiz (50 filas de un millón) | Con `(fecha, ciudad, id)`: Index Scan con 1.762 páginas (14,7 ms) o, si `ANALYZE` estima 1 fila, Seq Scan con 13.129 (154 ms) | Index Scan, 4 páginas, 0,24 ms |
| `compras (evento_id)` (`0003`) | `JOIN` de eventos con sus compras | Sin él, cada `JOIN` recorre `compras` | Sin medir en millones de filas |
| `eventos USING gin (detalles jsonb_path_ops)` (`0004`) | `detalles @> '{"sorteo": true}'`, 100 filas | Seq Scan, 31.529 páginas, 280 ms | Bitmap Heap Scan, 102 páginas, 4,2 ms |

## Qué cambió respecto a la v1

- `compras.clave` es `UNIQUE`: la `Idempotency-Key` vive con la compra y ya no hay respuesta 409 de «petición en curso»; una segunda petición con la misma clave espera a la primera y recibe su compra, con `Idempotent-Replayed: true`. Solo se guarda una compra que salió bien.
- Los eventos llevan `ciudad` (obligatoria) y `detalles` (un objeto JSON libre). `GET /eventos` admite `ciudad`, `desde` y `accesible=true`, ordena por `fecha, id` y su cursor lleva ambos.
- Los errores de la base se traducen en un solo sitio: `23505` y el `CHECK` del aforo, 409; `23503` y otros `CHECK`, 422; `40001` y `40P01`, 503.

## Qué no hace todavía

Sin usuarios (la compra no es de nadie), sin límite de peticiones, sin CORS, sin caché. Son los módulos 05 y 06.
