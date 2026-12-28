-- Embudo de equipos: alta, primera sugerencia en la primera semana y suscripción Pro.
-- Cada paso cuenta equipos distintos, de los que pasaron el paso anterior, creados antes de `:hoy`.
with equipos as (
  select id, created_at from public.teams where created_at < :'hoy'::date
),
activados as (
  select e.id, e.created_at
  from equipos e
  where exists (
    select 1 from public.sugerencias s
    where s.team_id = e.id and s.created_at < e.created_at + interval '7 days'
  )
),
pasos as (
  select
    (select count(*) from equipos) as alta,
    (select count(*) from activados) as primera_sugerencia,
    (select count(*) from activados a
      where exists (
        select 1 from public.suscripcion_cambios c
        where c.team_id = a.id and c.estado = 'pro' and c.cambiado_at < :'hoy'::date
      )) as suscripcion
)
select paso, equipos,
       round(100.0 * equipos / first_value(equipos) over (order by orden), 1) as pct_del_total,
       round(100.0 * equipos / lag(equipos) over (order by orden), 1)          as pct_del_paso_anterior
from pasos,
     lateral (values (1, 'alta del equipo', alta),
                     (2, 'primera sugerencia (7 días)', primera_sugerencia),
                     (3, 'suscripción Pro', suscripcion)) as v(orden, paso, equipos)
order by orden;
