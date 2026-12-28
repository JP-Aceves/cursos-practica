-- El panel de los lunes: seis números, la semana que acaba y la anterior. Semana = los 7 días
-- anteriores a `:hoy` (hoy no cuenta). Las cifras de dinero salen de `subscriptions` y de su historial.
with semanas as (
  select s as n, :'hoy'::date - 7 * s as hasta, :'hoy'::date - 7 * (s + 1) as desde
  from generate_series(0, 1) as s
),
altas as (
  select s.n, count(t.id) as v
  from semanas s left join public.teams t on t.created_at >= s.desde and t.created_at < s.hasta
  group by s.n
),
activos as (
  select s.n, count(distinct g.team_id) as v
  from semanas s left join public.sugerencias g on g.created_at >= s.desde and g.created_at < s.hasta
  group by s.n
),
activados as (
  -- De los equipos creados la semana anterior a cada una, qué porcentaje hizo su primera sugerencia en sus
  -- primeros 7 días. Se mide la semana anterior porque la ventana de los de esta semana aún no se ha cerrado.
  select s.n, round(100.0 * count(*) filter (where exists (
      select 1 from public.sugerencias g
      where g.team_id = t.id and g.created_at < t.created_at + interval '7 days'
    )) / nullif(count(*), 0), 0) as v
  from semanas s join public.teams t on t.created_at >= s.desde - 7 and t.created_at < s.hasta - 7
  group by s.n
),
cambios as (
  select s.n,
         count(*) filter (where c.estado = 'pro' and c.estado_anterior is distinct from 'pro')                    as nuevas,
         count(*) filter (where c.estado = 'cancelado' and c.estado_anterior in ('pro', 'impagado')) as canceladas
  from semanas s left join public.suscripcion_cambios c on c.cambiado_at >= s.desde and c.cambiado_at < s.hasta
  group by s.n
)
select 'equipos nuevos' as metrica,
       (select v from altas where n = 0) as esta_semana, (select v from altas where n = 1) as la_anterior
union all select 'activados en 7 días (%, equipos de la semana anterior)', (select v from activados where n = 0), (select v from activados where n = 1)
union all select 'equipos con alguna sugerencia', (select v from activos where n = 0), (select v from activos where n = 1)
union all select 'suscripciones nuevas', (select nuevas from cambios where n = 0), (select nuevas from cambios where n = 1)
union all select 'suscripciones canceladas', (select canceladas from cambios where n = 0), (select canceladas from cambios where n = 1)
union all select 'MRR (céntimos)',
       (select count(*) * :precio from public.subscriptions where estado in ('pro', 'impagado')), null;
