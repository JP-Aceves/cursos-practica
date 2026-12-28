# Módulo 09 · Diseño de sistemas

- `estimaciones/`: cuentas de servilleta (clase 01). `node estimar.ts`, `disponibilidad.ts`, `percentiles.ts`, `cardinalidad.ts`, `notificaciones.ts`.
- `resiliencia/amplificacion.ts`: 243 frente a 64 (clase 03). Usa `taquilla/src/externo.ts`.
- `acortador/DISENO.md`: el documento de diseño de la clase 04. No se construye.
- `taquilla/`: rama de la v5 del módulo 07 para escala y observabilidad (no es la v6: la v6, con Vitest y Testcontainers, es la del módulo 08). Tres réplicas detrás de nginx (`nginx/`),
  token bucket en Redis (`src/limitador-cubo.ts`), cliente con timeout, reintentos, presupuesto e interruptor
  (`src/externo.ts`, `servicio-simulado/`) y telemetría (`src/telemetria.ts`, `src/metricas.ts`, `otel/`, `grafana/`).
  Se levanta con `./scripts/generar-secretos.sh`, `docker compose up --build -d --wait`,
  `docker compose run --rm api1 node scripts/migrar.ts`.
Quien no tiene Node 26 instalado ejecuta cualquier archivo con
`docker run --rm -v "$PWD":/app -w /app node:26-slim node <archivo>.ts`.
