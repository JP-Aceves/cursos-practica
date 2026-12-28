# Qué hacer cuando salta cada aviso

Primero se deja estable; la causa se busca después.

## ServicioCaido
- Se nota: recepción no ve notas.
- Mira: `docker compose logs api` o `kubectl -n compas get pods`. Suele ser que no se puede cargar el modelo.
- Estable: `kubectl -n compas rollout undo deployment/compas`. Recepción puede seguir sin nota.

## MuchosErrores
- Se nota: algunas notas no salen.
- Mira: qué versión contesta (`compas_modelo`) y si acaba de cambiar.
- Estable: deshacer el último cambio.

## ServicioLento
- Se nota: recepción espera.
- Mira: `kubectl -n compas get hpa` y el uso del procesador.
- Estable: subir a mano las copias.

## SinLista
- Se nota: Olga trabaja con la lista de la semana pasada.
- Mira: el flujo `compas_lista` en Airflow, y si ha llegado la foto del lunes.
- Estable: `COMPAS_HOY=<lunes> python -m compas.lista`. Repetirlo no hace daño.

## NotasRaras
- Se nota: nada, todavía.
- Mira: `compas.deriva` y `compas.cambios`, por centro. ¿Es de golpe y en un solo sitio? Es un dato roto.
- Estable: si el dato está roto, la lista de la semana anterior sigue valiendo.

## SeVanMasDeLoQueDice
- Se nota: Olga dice que se va gente que no estaba en la lista.
- Mira: `compas.acierto`, por tarifa y por centro.
- Estable: una regla a mano para ese grupo hasta que haya respuestas maduras con las que reentrenar.
