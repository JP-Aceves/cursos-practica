# notas-api

API mínima de notas con `node:http`, sin framework. Node 26 y TypeScript ejecutado sin compilar.

## Arrancar

```bash
npm ci
cp .env.example .env
echo '[]' > data/notas.json
npm start          # con permisos restringidos
npm run dev        # con --watch, sin permisos
npm test
npm run typecheck
```

## Rutas

| Ruta | Respuesta |
|---|---|
| `GET /notas` | 200, lista de `{ id, resumen }` |
| `GET /notas/:id` | 200 con la nota, 404 si no existe |
| `POST /notas` | 201 con la nota creada; 400 si el JSON o el texto no valen; 413 si el cuerpo pasa de 1 MB |
| `GET /export` | El JSON de las notas comprimido con gzip |

## Configuración

Solo con `--env-file`: `PORT` (3000 por defecto) y `DATA_FILE` (`data/notas.json`). `.env` no se sube; `.env.example` sí.

## Permisos

`npm start` arranca con `--permission --allow-fs-read=. --allow-fs-write=data --allow-net`: el proceso solo lee la carpeta del proyecto, solo escribe en `data` y puede usar la red. `--allow-net` existe desde Node 25, así que `npm start` pide Node 25 o posterior; el curso usa Node 26. En un contenedor se arranca con `node`, no con `npm start`, para que SIGTERM llegue al proceso.

Qué NO protege `--permission`:

- Es un cinturón de seguridad contra errores del propio código, no un sandbox contra código malicioso.
- Sigue los enlaces simbólicos: un enlace dentro de `data` a `/etc/passwd` se lee.
- No controla lo que lee `--env-file`, que se carga al arrancar.
- No limita las variables de entorno: `process.env` se lee entero.
