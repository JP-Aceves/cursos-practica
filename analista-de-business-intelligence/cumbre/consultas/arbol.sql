-- Noviembre contra noviembre: gente que entra, cuántos compran y cuánto gastan.
set search_path to origen;
with ventas as (
  select date_trunc('month', momento)::date as mes,
         case when tienda_id = 7 then 'Web' else 'Tienda' end as canal,
         count(distinct pedido_id) as pedidos,
         sum(unidades * precio * (1 - descuento) / 1.21) as importe
  from pedidos join lineas using (pedido_id)
  where extract(month from momento) = 11
  group by 1, 2),
gente as (
  select date_trunc('month', fecha)::date as mes,
         case when tienda_id = 7 then 'Web' else 'Tienda' end as canal,
         sum(visitas) as visitas
  from visitas where extract(month from fecha) = 11
  group by 1, 2)
select mes, coalesce(canal, 'Todo') as canal, sum(visitas) as visitas, sum(pedidos) as pedidos,
       round(100.0 * sum(pedidos) / sum(visitas), 2) as conversion,
       round(sum(importe) / sum(pedidos), 2) as ticket,
       round(sum(importe)) as ventas
from ventas join gente using (mes, canal)
group by mes, rollup (canal)
order by canal, mes;
