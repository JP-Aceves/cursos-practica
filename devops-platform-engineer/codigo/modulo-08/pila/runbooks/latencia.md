# Runbook · LatenciaP99Alta

**Qué significa.** El 1 % de peticiones más lentas supera 500 ms durante dos minutos.

1. Mira `http_requests_in_flight` y la carga de la máquina: la saturación suele explicarlo.
2. Busca la ruta lenta: `histogram_quantile(0.99, sum by (le, route) (rate(http_request_duration_seconds_bucket[5m])))`.
3. Abre una traza lenta en Tempo (`{ resource.service.name = "taquilla-api" && duration > 500ms }`) y mira qué span tarda.
4. Si es la base de datos, mira las consultas lentas de PostgreSQL. Si es la máquina, escala o reduce la carga.

Es un ticket: se atiende en horario laboral salvo que `PresupuestoQuemaRapida` también esté activa.
