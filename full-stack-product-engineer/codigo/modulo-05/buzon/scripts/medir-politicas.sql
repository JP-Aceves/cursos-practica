-- Mide el mismo SELECT con las dos formas de escribir la política de lectura de `sugerencias`.
-- Necesita scripts/sembrar-carga.sql. Cada medición corre en una transacción que se deshace.
\echo '--- A. es_miembro(team_id): una llamada por fila'
begin;
alter policy "ver las sugerencias de mi equipo" on public.sugerencias
  using (privado.es_miembro(team_id));
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true) \gset
explain (analyze) select count(*) from public.sugerencias;
rollback;

\echo '--- B. team_id in (select privado.mis_equipos()): una llamada por consulta'
begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true) \gset
explain (analyze) select count(*) from public.sugerencias;
rollback;
