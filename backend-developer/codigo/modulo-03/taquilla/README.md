# Taquilla v1

API de venta de entradas para eventos, con Express 5, TypeScript sin compilar y los datos en memoria. Es el proyecto del curso «Backend Developer»; el módulo 04 le pone PostgreSQL debajo.

Versiones (comprobadas el 22 nov 2026): Node 26, Express 5.3.0, Zod 4.6.7, pino 10.4.0, pino-http 11.0.0, TypeScript 7.0.2.

## Arrancar

```bash
npm install
cp .env.example .env
npm run dev          # node --watch src/server.ts
npm run typecheck    # tsc --noEmit
```

## Qué hay

- `docs/diseno.md`: el contrato, escrito antes del código.
- `openapi.yaml`: el mismo contrato en OpenAPI 3.1; se valida con `npx @redocly/cli lint openapi.yaml` (`redocly.yaml` desactiva las reglas que aún no aplican).
- `bruno/`: colección de Bruno (9 peticiones, 18 aserciones); con la API recién arrancada, `bru run --env local` la pasa entera.
- `scripts/cincuenta.ts`: 50 compras a la vez contra un evento de aforo 10; nunca se venden más de 10.
- `.github/workflows/ci.yml`: `npm run typecheck` y el lint de OpenAPI en cada pull request (no ejecutado en GitHub).

## Rutas

| Ruta | Qué hace |
|---|---|
| `GET /health` | Comprueba que responde (no se registra en el log) |
| `GET /eventos?limit=&cursor=` | Lista por cursor |
| `POST /eventos` | Crea un evento |
| `GET /eventos/{id}` | Lee uno, con `ETag` y 304 |
| `PUT /eventos/{id}` | Lo reemplaza; con `If-Match`, 412 si la versión no es la actual |
| `DELETE /eventos/{id}` | Lo borra si no tiene ventas |
| `POST /compras` | Compra; exige `Idempotency-Key` |
| `GET /compras/{id}` | Lee una compra |

## Variables

| Variable | Qué hace |
|---|---|
| `PORT` | Puerto (3000) |
| `LOG_LEVEL` | Nivel de pino (`info`) |
| `LATENCIA_MS` | Espera simulada, en milisegundos, antes de comprar (0). Sirve para ver el 409 de una clave en curso |

## Qué no hace todavía

Datos en memoria (se pierden al reiniciar), sin usuarios (la clave de idempotencia no va ligada a nadie), sin límites de peticiones y sin CORS.
