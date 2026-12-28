-- Del noviembre pasado a este: cuánto es apertura, cantidad, mezcla, tarifa y descuento.
set search_path to origen;
with v as (
  select extract(year from momento)::int as anio, tienda_id, categoria,
         sum(unidades) as u,
         sum(unidades * l.precio) / 1.21 as tarifa,
         sum(unidades * l.precio * (1 - descuento)) / 1.21 as importe
  from pedidos join lineas l using (pedido_id) join productos using (producto_id)
  where extract(month from momento) = 11
  group by 1, 2, 3),
par as (
  select b.tienda_id, b.categoria, a.u as u0, b.u as u1,
         a.importe / a.u as p0, b.importe / b.u as p1,
         a.tarifa / a.u as t0, b.tarifa / b.u as t1,
         a.importe / a.tarifa as d0, b.importe / b.tarifa as d1
  from v a join v b using (tienda_id, categoria)
  where a.anio = 2025 and b.anio = 2026),
tot as (select sum(u0) as us0, sum(u1) as us1, sum(u0 * p0) as v0, sum(u1 * p1) as v1 from par)
select orden, efecto, round(euros) as euros
from (
  select 1 as orden, 'Noviembre de 2025' as efecto, v0 as euros from tot
  union all select 2, 'Tienda nueva', sum(importe) from v where tienda_id = 6 and anio = 2026
  union all select 3, 'Cantidad', (us1 - us0) * v0 / us0 from tot
  union all select 4, 'Mezcla', sum(u1 * p0) - max(us1 * v0 / us0) from par, tot
  union all select 5, 'Tarifa', sum(u1 * (t1 - t0) * d0) from par
  union all select 6, 'Descuento', sum(u1 * t1 * (d1 - d0)) from par
  union all select 7, 'Noviembre de 2026', sum(importe) from v where anio = 2026) as x
order by orden;
