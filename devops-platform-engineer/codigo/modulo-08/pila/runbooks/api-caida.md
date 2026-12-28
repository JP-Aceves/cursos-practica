# Runbook · ApiCaida y TaquillaSinSeries

**Qué significa.** Prometheus no consigue leer `/metrics` de Taquilla. Puede ser que la API esté caída o que solo falle la red.

1. `docker compose ps api` y `docker compose logs api --tail 50`.
2. `curl -s localhost:3000/health`: si responde, el problema es el rastreo, no la API.
3. Si el contenedor se reinicia en bucle, mira la base de datos y Redis (`docker compose ps db redis-cache redis-datos`).
4. Arráncala de nuevo con `docker compose up -d api` y comprueba que `up{job="taquilla"}` vuelve a 1.

`TaquillaSinSeries` es un ticket y queda inhibido mientras `ApiCaida` esté activa.
