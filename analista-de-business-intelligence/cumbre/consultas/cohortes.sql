-- Clientes por mes de primera compra: qué parte vuelve en cada mes siguiente.
set search_path to origen;
with compra as (
  select cliente_id, date_trunc('month', momento)::date as mes,
         min(date_trunc('month', momento)::date) over (partition by cliente_id) as cohorte
  from pedidos where cliente_id is not null),
k as (
  select cohorte, cliente_id,
         (extract(year from age(mes, cohorte)) * 12 + extract(month from age(mes, cohorte)))::int as mes_n
  from compra),
n as (
  select cohorte, count(distinct cliente_id) as clientes,
         count(distinct cliente_id) filter (where mes_n = 1) as v1,
         count(distinct cliente_id) filter (where mes_n = 2) as v2,
         count(distinct cliente_id) filter (where mes_n = 3) as v3,
         count(distinct cliente_id) filter (where mes_n between 1 and 6) as v6,
         extract(month from age('2026-11-01', cohorte)) + 12 * extract(year from age('2026-11-01', cohorte)) as vividos
  from k group by 1)
select cohorte, clientes,
       case when vividos >= 1 then round(100.0 * v1 / clientes, 1) end as mes_1,
       case when vividos >= 2 then round(100.0 * v2 / clientes, 1) end as mes_2,
       case when vividos >= 3 then round(100.0 * v3 / clientes, 1) end as mes_3,
       case when vividos >= 6 then round(100.0 * v6 / clientes, 1) end as en_6_meses
from n
where cohorte between '2025-08-01' and '2026-10-01'
order by 1;
