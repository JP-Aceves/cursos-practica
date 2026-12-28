-- Retención mensual por cohortes. Acción inicial: la primera sugerencia del equipo; la cohorte es
-- el mes de esa primera sugerencia. Acción de valor: crear otra sugerencia en el mes N. Mes 0 es
-- siempre 100 %. Cada equipo cuenta una vez por mes y solo se enseñan los meses ya cerrados.
with primera as (
  select team_id, date_trunc('month', min(created_at))::date as cohorte
  from public.sugerencias
  group by team_id
),
actividad as (
  select distinct p.cohorte, p.team_id,
         (extract(year from age(date_trunc('month', s.created_at), p.cohorte)) * 12
          + extract(month from age(date_trunc('month', s.created_at), p.cohorte)))::int as mes_n
  from primera p
  join public.sugerencias s on s.team_id = p.team_id
),
tamano as (
  select cohorte, count(*) as equipos from primera group by cohorte
)
select to_char(t.cohorte, 'YYYY-MM') as cohorte,
       t.equipos,
       -- Un mes N está cerrado si termina antes de `:hoy`; si no, la celda queda vacía (null).
       round(100.0 * count(a.team_id) filter (where a.mes_n = 0) / t.equipos, 0) as m0,
       case when (t.cohorte + interval '2 months')::date <= :'hoy'::date
            then round(100.0 * count(a.team_id) filter (where a.mes_n = 1) / t.equipos, 0) end as m1,
       case when (t.cohorte + interval '3 months')::date <= :'hoy'::date
            then round(100.0 * count(a.team_id) filter (where a.mes_n = 2) / t.equipos, 0) end as m2,
       case when (t.cohorte + interval '4 months')::date <= :'hoy'::date
            then round(100.0 * count(a.team_id) filter (where a.mes_n = 3) / t.equipos, 0) end as m3
from tamano t
left join actividad a using (cohorte)
group by t.cohorte, t.equipos
order by t.cohorte;
