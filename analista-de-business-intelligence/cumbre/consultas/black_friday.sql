-- Los que llegaron en Black Friday contra el resto del otoño: vuelven en 180 días.
set search_path to origen;
with alta as (
  select cliente_id, min(momento)::date as dia from pedidos where cliente_id is not null group by 1),
x as (
  select dia in ('2025-11-28', '2025-11-29') as black_friday,
         exists (select from pedidos p where p.cliente_id = a.cliente_id
                 and p.momento::date > dia and p.momento::date <= dia + 180) as vuelve
  from alta a where dia between '2025-10-01' and '2025-12-31')
select black_friday, count(*) as clientes, count(*) filter (where vuelve) as vuelven,
       round(100.0 * count(*) filter (where vuelve) / count(*), 1) as porcentaje
from x group by 1 order by 1;
