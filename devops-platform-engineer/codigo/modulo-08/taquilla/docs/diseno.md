# Taquilla v3 · Diseño del contrato

El contrato de la v2 (módulo 04, con los datos en PostgreSQL 18) con usuarios, sesión y compras que tienen dueño (módulo 05). El código lo sigue; si el código y
este documento discrepan, se arregla uno de los dos.

## Recursos

| Recurso | Qué es | Identificador |
|---|---|---|
| `eventos` | Algo que tiene fecha, lugar, ciudad, aforo, precio y unos `detalles` libres | entero, lo numera la base (`GENERATED ALWAYS AS IDENTITY`) |
| `compras` | Una compra de entradas de un evento; es de un usuario | UUID, lo da la base (`uuidv7()`) |
| `usuarios` y sesiones | Quien compra; la sesión es una fila con su secreto en hash | UUID, lo da la base. La sesión, un identificador aleatorio |

Las compras no cuelgan de `/eventos/{id}`: una compra tiene vida propia y se consulta por su dirección. El evento
va en el cuerpo (`eventoId`).

## Rutas

| Método y ruta | Qué hace | Éxito | Fallos que puede dar |
|---|---|---|---|
| `GET /health` | Dice si la API responde | 200 | |
| `GET /eventos?limit=&cursor=&ciudad=&desde=&accesible=true` | Lista por cursor, ordenada por `fecha, id` | 200 | 422 |
| `POST /eventos` | Crea un evento (solo `admin`) | 201 y `Location` | 400, 401, 403, 422 |
| `GET /eventos/{id}` | Lee uno | 200 o 304 | 404 |
| `PUT /eventos/{id}` | Lo reemplaza (solo `admin`) | 200 | 400, 401, 403, 404, 409, 412, 422 |
| `DELETE /eventos/{id}` | Lo borra si no tiene compras (solo `admin`) | 204 | 401, 403, 404, 409 |
| `POST /auth/registro` | Crea una cuenta | 201 | 409, 422 |
| `POST /auth/login` | Inicia sesión; deja la cookie `__Host-sid` | 200 | 401, 422, 429 |
| `POST /auth/logout` | Cierra la sesión | 204 | 401 |
| `GET /auth/yo` | El usuario de la sesión | 200 | 401 |
| `POST /auth/contrasena` | Cambia la contraseña y cierra las demás sesiones | 204 | 401, 422 |
| `POST /compras` | Compra entradas (con `Idempotency-Key`) | 201 y `Location` | 400, 401, 409, 422, 503 |
| `GET /compras` | Las compras del usuario | 200 | 401 |
| `GET /compras/{id}` | Lee una compra propia | 200 | 401, 404 |
| `PATCH /compras/{id}` | Cambia el correo de una compra propia | 200 | 401, 404, 422 |
| `DELETE /compras/{id}` | Cancela una compra propia | 204 | 401, 404 |

## Reglas del contrato

- Dinero en céntimos enteros (`precioCentimos`, `totalCentimos`). Fechas en ISO 8601 con `Z`.
- `detalles` es un objeto JSON libre (idiomas, accesibilidad, edad mínima…), guardado en `jsonb`.
  `accesible=true` filtra con `detalles @> '{"accesible": true}'`.
- Una respuesta de lista es siempre un objeto: `{ "items": [...], "nextCursor": "..." | null }`. El cursor
  lleva la `fecha` y el `id` del último elemento.
- Todo error es `application/problem+json` (RFC 9457) con `type`, `title`, `status`, `detail`, `instance` y
  `requestId`.
- 400: el cuerpo no se puede leer (JSON roto) o falta la `Idempotency-Key`. 422: se lee, pero no cumple el
  contrato (también si la base rechaza un valor por un `CHECK` o una referencia rota, o si la clave ya se usó
  con otro cuerpo). 409: choca con el estado actual (sin entradas, evento cancelado, evento con compras, aforo
  por debajo de lo vendido). 412: el `If-Match` no coincide. 503: la compra chocó con otras más veces de las
  que se reintenta (`40001` o `40P01`); el cliente puede repetirla con la misma clave.
- Los errores de la base se traducen en un solo sitio (`src/errores-sql.ts`) y nunca llevan el texto de
  PostgreSQL: `23505` y el `CHECK` del aforo, 409; `23503` al insertar y los demás `CHECK`, 422; `23503` al
  borrar, 409; `40001` y `40P01`, 503.
- 401: no hay sesión válida. 403: hay sesión, pero el rol no basta (crear un evento sin ser `admin`) o el
  origen de una escritura no está permitido. 429: demasiados logins fallidos.
- Una compra ajena responde 404 y no 403, igual que una que no existe, para no revelar que el identificador
  existe (RFC 9110, 15.5.4).
- Ninguna ruta se escribe sin declarar su permiso (`publico`, `conSesion` o `soloAdmin`); un test lo comprueba.

## Idempotencia y concurrencia

- La `Idempotency-Key` se guarda en `compras.clave`, con `UNIQUE (usuario_id, clave)`: la clave es de cada usuario, y dos usuarios pueden elegir la misma sin verse. Una repetición con la misma clave y el
  mismo cuerpo devuelve la compra guardada con `Idempotent-Replayed: true`; con otro cuerpo, 422. Dos
  peticiones a la vez con la misma clave crean una sola compra: la segunda espera a la primera y recibe su
  compra. Ya no hay 409 de «petición en curso».
- Solo se guarda una compra que salió bien: una que falla hace `ROLLBACK` y no deja clave.
- La compra bloquea la fila del evento con `SELECT … FOR UPDATE` antes de decidir (estrategia `bloqueo`, la
  de serie). El `CHECK (vendidas <= aforo)` es la última red. 50 compras a la vez contra un aforo de 10
  venden 10.

## Esquema

- Versionado en `migraciones/` (`0001` a `0005`) y aplicado por `scripts/migrar.ts`, que apunta lo aplicado
  en `migraciones_aplicadas` y toma un bloqueo de aviso para que dos instancias no migren a la vez.
- Cada índice tiene su plan en el `README`.

## Compatibilidad

- Compatible: añadir un campo opcional a una respuesta, una ruta nueva, un parámetro de consulta opcional.
- Rompiente: quitar o renombrar un campo, volver obligatorio un campo o un parámetro, cambiar un tipo, cambiar
  el significado de un código.
- De la v2 a la v3, `POST /compras` exige sesión y `POST /eventos` exige ser `admin`, `email` deja de ser obligatorio en una compra y la clave de idempotencia es por usuario: con clientes reales serían cambios rompientes. La v2 no tenía clientes, así que no se versiona la URL.
- De la v1 a la v2, `ciudad` pasa a ser obligatoria al crear un evento, y el 409 de «petición en curso»
  desaparece: con clientes reales serían cambios rompientes. La v1 no tenía clientes, así que no se versiona
  la URL.
- Versión: ninguna en la URL. Mientras los cambios sean compatibles no hace falta; si llega uno rompiente se
  decide entonces.
