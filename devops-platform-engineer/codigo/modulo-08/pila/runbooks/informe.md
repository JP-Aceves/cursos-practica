# Runbook · InformeSinExitoReciente

**Qué significa.** El informe que se ejecuta cada 4 horas lleva más de 9 horas sin terminar bien: ya se han perdido dos ejecuciones.

1. Mira el log del worker: `{job="taquilla", servicio="worker"}`.
2. Comprueba que la cola y Redis responden.
3. Lanza el informe a mano y vigila que `taquilla_informe_ultimo_exito_seconds` avance.
