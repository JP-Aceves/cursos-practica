# Taquilla, rama de la v5 para escala y observabilidad (módulo 09)

No es la v6 ni una v7. La v6 es la del módulo 08 (`codigo/modulo-08/taquilla/`: Vitest, Supertest, Testcontainers,
`correo-http.ts` y el workflow `tests.yml`), y sus 110 tests siguen viviendo allí. Esta carpeta es una rama de la v5
del módulo 07 para experimentar con réplicas, límites, resiliencia y telemetría, sin worker (el laboratorio no
encola correos). Por eso `package.json` dice 5.1.0.

## Levantarla

```bash
./scripts/generar-secretos.sh
docker compose up --build -d --wait      # api1, api2, api3, lb (nginx), externo, db, dos Redis y la telemetría
docker compose run --rm api1 node scripts/migrar.ts
docker compose exec -T db psql -U postgres -d taquilla < scripts/semilla.sql
curl localhost:8080/quien                 # qué réplica contesta
```

Con `PUERTO_LB`, `PUERTO_JAEGER`, `PUERTO_PROMETHEUS`, `PUERTO_GRAFANA` y `PUERTO_EXTERNO` se cambian los puertos (8080, 16686, 9090, 3001 y 4000).

## Qué hay de nuevo

- `nginx/`: `default.conf` (upstream con `zone`, `max_fails`, `keepalive`) y `metodo.conf` (round robin o `least_conn;`; hay copias en `round-robin.conf` y `least-conn.conf`).
- `src/limitador-cubo.ts`: token bucket por IP, `CUBO_MODO` (`apagado`, `registrar`, `aplicar`) y `CUBO_ALMACEN` (`redis`, `memoria`).
- `src/externo.ts`, `src/rutas-externo.ts`, `servicio-simulado/`: cliente con timeout, reintentos con azar, presupuesto e interruptor. `GET /externo/cotizacion`; el servicio simulado se configura con `POST /config?fallo=0.3&latencia=300`.
- `src/telemetria.ts` (con `--import`), `src/metricas.ts`, `otel/` y `grafana/`: OpenTelemetry, Collector, Jaeger, Prometheus y un panel con las cuatro señales. `scripts/traza.ts` imprime una traza de Jaeger como árbol.
- `scripts/carga.ts`: lanza N peticiones con C a la vez y da reparto y percentiles. `scripts/experimento-*.sh.txt`: los guiones de las medidas del módulo, con el proyecto `taquilla` y los puertos de las clases (en la máquina de pruebas se lanzaron con el proyecto `bd-m09` o `bd-m09r` y otros puertos). Usan bash, no zsh.
- `test/externo.test.ts` y `test/limitador-cubo.test.ts`: 8 tests nuevos con `node --test --test-reporter=tap` (los de la v5; Vitest es del módulo 08), sin Redis ni red: `docker run --rm -v "$PWD":/app -w /app node:26-slim node --test --test-reporter=tap test/externo.test.ts test/limitador-cubo.test.ts`.

No incluye `experimentos/`, `despliegue/` ni el workflow de la v5: están en `codigo/modulo-07/`.
