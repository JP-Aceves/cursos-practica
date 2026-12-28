# Runbook · PresupuestoQuemaRapida, PresupuestoQuemaMedia y PresupuestoQuemaLenta

**Qué significa.** Taquilla devuelve errores 5xx a un ritmo que gasta el presupuesto del 99,9 % más deprisa de lo sostenible.
La rápida y la media despiertan a la guardia; la lenta abre un ticket.

**1. Comprueba si hubo un cambio.** ¿Se desplegó algo en la última hora? Mira el historial de despliegues antes que los logs.

**2. Mitiga primero.** Si hubo un cambio, vuelve a la versión anterior (en el laboratorio:
`FALLO_5XX=0 docker compose up -d api`). No busques la causa antes de que los errores paren.

**3. Confirma el efecto.** `sum(rate(http_requests_total{code=~"5.."}[1m]))` debe bajar a cero en menos de un minuto.
La alerta rápida se apaga sola cuando la ventana de 5 minutos queda limpia.

**4. Busca la causa.** Con el tiempo ganado:
- Logs: `{job="taquilla", servicio="api"} | json | res_statusCode=~"5.."`
- Trazas: `{ status = error }` en Tempo.
- Si no hubo cambio, mira `up`, la base de datos y Redis.

**5. Escala** si en 30 minutos no hay mejora o hace falta otro equipo.
