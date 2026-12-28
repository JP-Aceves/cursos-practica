-- Tres maneras de multiplicar por accidente, y la buena.
set search_path to origen;
\echo Una fila por visita y dia pegada a cada pedido
select round(sum(unidades * precio * (1 - descuento) / 1.21)) as ventas
from pedidos p join lineas using (pedido_id) join visitas v on v.fecha = p.momento::date
where momento >= '2026-11-01';
\echo Sumar el objetivo despues de unir pedidos
select sum(objetivo) as objetivo
from pedidos p join objetivos o
  on o.tienda_id = p.tienda_id and o.mes = date_trunc('month', p.momento)
where o.mes = '2026-11-01';
\echo Cada tabla a su grano primero, y luego se unen
with ventas as (
  select tienda_id, sum(unidades * precio * (1 - descuento)) / 1.21 as importe
  from pedidos join lineas using (pedido_id)
  where momento >= '2026-11-01'
  group by 1)
select t.nombre, round(v.importe) as ventas, o.objetivo,
       round(100 * v.importe / o.objetivo) as cumple
from tiendas t
join ventas v using (tienda_id)
join objetivos o on o.tienda_id = t.tienda_id and o.mes = '2026-11-01'
order by cumple;
