# lab-http (solución de referencia del módulo 01)

`lab.mjs` es el de la clase 01, sin cambios. Ejecuta con Node 26: `node lab.mjs`. Colección de Bruno (solo aserciones, sin JavaScript): `cd bruno && bru run --env local`.

| Cabecera | Dónde sale | Qué dice |
|---|---|---|
| `ETag` | `GET /productos/:id` | Etiqueta de la versión; el cliente la devuelve en `If-None-Match` |
| `Cache-Control: private, no-cache` | `GET /productos/:id` | Solo el navegador la guarda y siempre revalida |
| `Location` | `POST /productos` (201) | Dónde está el producto nuevo |
| `WWW-Authenticate` | `GET /admin` sin credenciales (401) | Esquema que espera el servidor |
| `Retry-After` | `GET /limitado` (429) | Segundos de espera |
| `Set-Cookie` | `POST /login` | Sesión: `HttpOnly`, `SameSite=Lax`, `Max-Age=3600` |
| `Access-Control-Allow-*` y `Max-Age` | `OPTIONS` | Respuesta al preflight del origen `http://localhost:5173` |
| `Vary: Origin` | Todas | El resultado depende del origen que pregunta |

`GET /productos` no lleva `Cache-Control`, así que una caché puede calcular su vida por heurística. Para un listado
público que cambia a diario, la propuesta es `Cache-Control: public, max-age=60`: fresco un minuto, también en
cachés compartidas. Escribirlo en `lab.mjs` queda para después del módulo 02.
