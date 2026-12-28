-- Los dos productos que más venden de cada categoría, y su peso en ella.
set search_path to origen;
with p as (
  select categoria, nombre, sum(unidades * l.precio * (1 - descuento)) / 1.21 as ventas
  from lineas l join productos using (producto_id) join pedidos using (pedido_id)
  where momento >= '2026-11-01'
  group by 1, 2),
r as (
  select *, row_number() over c as puesto,
         100 * ventas / sum(ventas) over (partition by categoria) as peso
  from p window c as (partition by categoria order by ventas desc))
select categoria, puesto, nombre, round(ventas) as ventas, round(peso, 1) as peso
from r where puesto <= 2
order by categoria, puesto;
