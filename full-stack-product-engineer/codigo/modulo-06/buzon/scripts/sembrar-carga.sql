-- Datos de carga para medir planes: un equipo «Carga» con 100.000 sugerencias y veinte equipos
-- pequeños para el problema N+1. Se lanza dentro del contenedor de la base y se deshace con
-- scripts/limpiar-carga.sql. No es una migración ni un seed: no entra en el historial.
insert into public.teams (id, nombre)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Carga');

insert into public.memberships (team_id, user_id, rol)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '11111111-1111-4111-8111-111111111111', 'admin');

insert into public.sugerencias (team_id, autor_id, titulo, etiquetas, estado, created_at)
select
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  '11111111-1111-4111-8111-111111111111',
  'Sugerencia ' || g,
  array[(array['interfaz', 'rendimiento', 'integraciones', 'informes'])[1 + g % 4]],
  (array['nueva', 'planificada', 'descartada'])[1 + g % 3],
  timestamptz '2026-01-01 00:00+00' + g * interval '4 minutes'
from generate_series(1, 100000) as g;

insert into public.teams (id, nombre)
select ('dddddddd-dddd-4ddd-8ddd-' || lpad(g::text, 12, '0'))::uuid, 'Equipo ' || lpad(g::text, 2, '0')
from generate_series(1, 20) as g;

insert into public.sugerencias (team_id, autor_id, titulo)
select ('dddddddd-dddd-4ddd-8ddd-' || lpad(t::text, 12, '0'))::uuid,
       '11111111-1111-4111-8111-111111111111',
       'Idea ' || t || '-' || s
from generate_series(1, 20) as t, generate_series(1, 3) as s;

analyze public.sugerencias;
