-- Clasificación de las sugerencias: cuatro campos que escribe el trabajo en segundo plano con la
-- clave secreta. Ningún usuario con sesión los toca: su GRANT de UPDATE sigue siendo solo
-- (estado, archivada). Se escriben juntos o ninguno.

alter table public.sugerencias
  add column categoria      text
    check (categoria in ('funcionalidad', 'error', 'rendimiento', 'diseno', 'otro')),
  add column urgencia       smallint check (urgencia between 1 and 3),
  add column resumen_ia     text check (char_length(resumen_ia) <= 200),
  add column clasificada_at timestamptz,
  add constraint sugerencias_clasificacion_completa check (
    (categoria is null and urgencia is null and resumen_ia is null and clasificada_at is null)
    or (categoria is not null and urgencia is not null and resumen_ia is not null and clasificada_at is not null)
  );

grant update (categoria, urgencia, resumen_ia, clasificada_at) on public.sugerencias to service_role;

-- La vista otra vez: `s.*` se fija al crearla y no ve las columnas nuevas.
drop view public.sugerencias_con_votos;
create view public.sugerencias_con_votos
  with (security_invoker = true) as
  select s.*, (select count(*) from public.votos v where v.sugerencia_id = s.id)::int as votos
  from public.sugerencias s;
grant select on public.sugerencias_con_votos to authenticated, service_role;
