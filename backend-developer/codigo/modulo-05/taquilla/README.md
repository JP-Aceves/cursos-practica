# Taquilla v3

API de venta de entradas para eventos, con Express 5, TypeScript sin compilar y los datos en PostgreSQL 18. Es el proyecto del curso «Backend Developer». Esta versión (módulo 05) añade usuarios con contraseña Argon2id, sesión opaca en PostgreSQL, compras que solo ve su dueño, roles y un endurecimiento básico (Helmet, CORS con credenciales, límite de intentos de login).

Versiones (comprobadas el 22 nov 2026): Node 26, PostgreSQL 18, `pg` 8.23.1, Express 5.3.0, Zod 4.6.7, pino 10.4.0, pino-http 11.0.0, Helmet 8.3.0, express-rate-limit 8.7.5, cors 2.8.6, cookie-parser 1.4.7, TypeScript 7.0.2.

## Arrancar

La clave de la base se genera y se guarda en `.env` (que no se sube al repositorio); nada de claves escritas en una orden o en un fichero versionado.

```bash
cp .env.example .env
clave=$(openssl rand -hex 16)
printf 'POSTGRES_PASSWORD=%s\nDATABASE_URL=postgres://postgres:%s@localhost:5432/taquilla\n' "$clave" "$clave" >> .env
docker run -d --name taquilla-pg -p 5432:5432 \
  -e POSTGRES_PASSWORD="$clave" -e POSTGRES_DB=taquilla \
  -v taquilla-datos:/var/lib/postgresql postgres:18
npm install
npm run migrar        # aplica las migraciones/*.sql que falten (la 0005 es de este módulo)
docker exec -i taquilla-pg psql -U postgres -d taquilla < scripts/semilla.sql
read -rs ADMIN_PASSWORD && export ADMIN_PASSWORD   # escribe la contraseña sin que se vea ni quede en el historial
ADMIN_EMAIL=jefa@example.com npm run crear-admin
npm run dev           # node --watch src/server.ts
npm run typecheck     # tsc --noEmit
npm test              # node --test --test-reporter=tap (necesita la base)
```

## Qué hay

- `src/auth/`: `password.ts` (Argon2id con `crypto.argon2`), `politica.ts` (NIST SP 800-63B-4), `usuarios.ts`, `sesiones.ts` (la interfaz `AlmacenDeSesiones` y su versión PostgreSQL; el módulo 06 pone Redis detrás), `middleware.ts` (`publico`, `conSesion`, `soloAdmin`), `rutas.ts` (`/auth/*`) y `limites.ts` (límite de intentos de login).
- `src/seguridad.ts`: Helmet, CORS con una lista de orígenes y rechazo de orígenes ajenos en escrituras.
- `migraciones/0005_usuarios_y_sesiones.sql`: `usuarios`, `sesiones`, `compras.usuario_id` y la clave de idempotencia por usuario.
- `test/`: sesión, BOLA con dos usuarios, límite de intentos, cabeceras y CORS, y el test que falla si una ruta no declara permiso. Los tests de autorización completos son del módulo 08.
- `scripts/recorrido-*.sh`: el recorrido con `curl` (sesión, BOLA y límite de intentos).
- `scripts/cincuenta.ts`: 50 compras a la vez contra un evento de aforo 10; necesita `COOKIE` con la sesión de un administrador.
- `experimentos/`: los de la v2 (los `.sh` usan el contenedor `taquilla-pg` o el de la variable `PG`) y los tres de este módulo.
- `experimentos/14-cabeceras.ts`, `15-mass-assignment.ts`, `16-bola.ts`: los ejemplos de la clase 04.

## Variables

| Variable | Qué hace |
|---|---|
| `PORT`, `LOG_LEVEL`, `POOL_MAX`, `ESTRATEGIA_COMPRA` | Como en la v2 |
| `DATABASE_URL`, `POSTGRES_PASSWORD` | La base y su clave, generada y solo en `.env` |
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

## Qué cambió respecto a la v2

- Registro, login, logout, `GET /auth/yo` y cambio de contraseña. Sesión nueva en cada login, caducidad absoluta de 8 horas y de 30 minutos sin uso.
- `POST /compras` exige sesión y guarda el dueño; `GET`, `PATCH` y `DELETE /compras/{id}` solo funcionan sobre las propias (una ajena da el mismo 404 que una inexistente). `POST`, `PUT` y `DELETE` de eventos son de `admin`.
- `compras.clave` ya no es única en toda la tabla sino por usuario. El correo de una compra es opcional en el cuerpo: por defecto, el del usuario.
- La colección de Bruno de la v2 se retira: sus peticiones no llevan sesión. El recorrido con `curl` y los tests la sustituyen.

## Qué no hace todavía

Las sesiones y los contadores del límite viven en PostgreSQL y en memoria: con varias instancias no se comparten (módulo 06, Redis). No hay recuperación de cuenta por correo (módulo 06, cola de correos), ni confirmación del correo, ni segundo factor, ni passkeys.
