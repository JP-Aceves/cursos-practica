-- La web antes y después del 10 % permanente de septiembre.
set search_path to origen;
with mes as (
  select date_trunc('month', momento)::date as mes, count(distinct pedido_id) as pedidos,
         sum(unidades * precio) / 1.21 as tarifa,
         sum(unidades * precio * (1 - descuento)) / 1.21 as importe,
         sum(unidades * precio * (1 - descuento)) / 1.21 - sum(unidades * coste) as margen
  from pedidos join lineas l using (pedido_id)
  join (select producto_id, coste from productos) as c using (producto_id)
  where tienda_id = 7
  group by 1),
gente as (
  select date_trunc('month', fecha)::date as mes, sum(visitas) as visitas
  from visitas where tienda_id = 7 group by 1)
select mes, visitas, round(100.0 * pedidos / visitas, 2) as conversion,
       round(importe / pedidos, 2) as ticket,
       round(100 * (1 - importe / tarifa), 1) as descuento,
       round(100 * margen / importe, 1) as margen
from mes join gente using (mes)
where mes in ('2025-10-01', '2026-05-01', '2026-06-01', '2026-08-01', '2026-09-01', '2026-10-01')
order by mes;
