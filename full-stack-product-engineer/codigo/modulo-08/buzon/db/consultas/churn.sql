-- Churn mensual de suscripción: equipos de pago que pasan a `cancelado` en el mes, entre los que
-- eran de pago (`pro` o `impagado`) al empezar el mes. El estado «a una fecha» sale del último
-- cambio anterior a esa fecha. Un mes sin cerrar (el que contiene `:hoy`) no se cuenta.
with meses as (
  select m::date as mes
  from generate_series(date '2026-10-01', :'hoy'::date - 1, interval '1 month') as m
  where (m + interval '1 month')::date <= :'hoy'::date
),
al_empezar as (
  select m.mes, count(*) filter (where u.estado in ('pro', 'impagado')) as de_pago
  from meses m
  left join lateral (
    select distinct on (team_id) team_id, estado
    from public.suscripcion_cambios c
    where c.cambiado_at < m.mes
    order by team_id, cambiado_at desc
  ) u on true
  group by m.mes
),
movimientos as (
  select m.mes,
         count(distinct c.team_id) filter (where c.estado = 'cancelado' and c.estado_anterior in ('pro', 'impagado')) as perdidos,
         count(distinct c.team_id) filter (where c.estado = 'pro' and c.estado_anterior is distinct from 'pro')       as nuevos
  from meses m
  left join public.suscripcion_cambios c
    on c.cambiado_at >= m.mes and c.cambiado_at < m.mes + interval '1 month'
  group by m.mes
)
select to_char(a.mes, 'YYYY-MM') as mes,
       a.de_pago        as de_pago_al_empezar,
       v.nuevos,
       v.perdidos,
       round(100.0 * v.perdidos / nullif(a.de_pago, 0), 1) as churn_pct
from al_empezar a
join movimientos v using (mes)
order by a.mes;
