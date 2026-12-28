# Taquilla v1 · Diseño del contrato

Escrito antes de la primera ruta. El código lo sigue; si el código y este documento discrepan, se arregla uno de los dos.

## Recursos

| Recurso | Qué es | Identificador |
|---|---|---|
| `eventos` | Algo que tiene fecha, lugar, aforo y precio | entero, lo da el servidor |
| `compras` | Un intento de comprar entradas de un evento | UUID, lo da el servidor |

Las compras no cuelgan de `/eventos/{id}`: una compra tiene vida propia y se consulta por su dirección. El evento va en el cuerpo (`eventoId`).

## Rutas

| Método y ruta | Qué hace | Éxito | Fallos que puede dar |
|---|---|---|---|
| `GET /health` | Dice si la API responde | 200 | |
| `GET /eventos?limit=&cursor=` | Lista por cursor | 200 | 422 |
| `POST /eventos` | Crea un evento | 201 y `Location` | 400, 422 |
| `GET /eventos/{id}` | Lee uno | 200 o 304 | 404 |
| `PUT /eventos/{id}` | Lo reemplaza | 200 | 400, 404, 409, 412, 422 |
| `DELETE /eventos/{id}` | Lo borra si no tiene ventas | 204 | 404, 409 |
| `POST /compras` | Compra entradas (con `Idempotency-Key`) | 201 y `Location` | 400, 409, 422 |
| `GET /compras/{id}` | Lee una compra | 200 | 404 |

## Reglas del contrato

- Dinero en céntimos enteros (`precioCentimos`, `totalCentimos`). Fechas en ISO 8601 con `Z`.
- Una respuesta de lista es siempre un objeto: `{ "items": [...], "nextCursor": "..." | null }`.
- Todo error es `application/problem+json` (RFC 9457) con `type`, `title`, `status`, `detail`, `instance` y `requestId`.
- 400: el cuerpo no se puede leer (JSON roto). 422: se lee, pero no cumple el contrato. 409: choca con el estado actual (sin entradas, evento con ventas). 412: el `If-Match` no coincide.
- Un recurso privado respondería 404 y no 403 para no revelar que existe; Taquilla v1 no tiene usuarios, así que no aplica hasta el módulo 05.

## Compatibilidad

- Compatible: añadir un campo opcional a una respuesta, una ruta nueva, un parámetro de consulta opcional.
- Rompiente: quitar o renombrar un campo, volver obligatorio un campo o un parámetro, cambiar un tipo, cambiar el significado de un código.
- Versión: ninguna en la URL. Mientras los cambios sean compatibles no hace falta; si llega uno rompiente se decide entonces.
