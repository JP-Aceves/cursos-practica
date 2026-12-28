-- «¿Cuánto vendimos en noviembre?» Seis respuestas correctas.
set search_path to origen;
with v as (
  select l.unidades, l.precio, l.descuento, c.coste
  from pedidos join lineas l using (pedido_id) join productos c using (producto_id)
  where momento >= '2026-11-01' and momento < '2026-12-01'),
d as (
  select dv.fecha, p.momento::date as vendido,
         dv.unidades * l.precio * (1 - l.descuento) / 1.21 as importe
  from devoluciones dv
  join lineas l using (pedido_id, linea)
  join pedidos p using (pedido_id)),
s as (
  select sum(unidades * precio * (1 - descuento)) as cobrado,
         sum(unidades * precio) / 1.21 as tarifa,
         sum(unidades * precio * (1 - descuento)) / 1.21 as brutas,
         sum(unidades * coste) as coste
  from v),
r as (
  select sum(importe) filter (where fecha   between '2026-11-01' and '2026-11-30') as devuelto_en_nov,
         sum(importe) filter (where vendido between '2026-11-01' and '2026-11-30') as de_lo_vendido
  from d)
select n, que, round(importe) as euros
from s, r, lateral (values
  (1, 'Lo cobrado, con IVA', cobrado),
  (2, 'A precio de tarifa, sin IVA', tarifa),
  (3, 'Ventas brutas: sin IVA y con descuento', brutas),
  (4, 'Netas: menos lo devuelto en noviembre', brutas - devuelto_en_nov),
  (5, 'Netas: menos lo devuelto de lo vendido en noviembre', brutas - de_lo_vendido),
  (6, 'Margen: ventas brutas menos el coste', brutas - coste)) as x (n, que, importe)
order by n;
