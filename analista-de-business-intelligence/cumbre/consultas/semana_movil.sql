-- «Los últimos siete días»: siete filas no son siete días si algún día se cierra.
set search_path to origen;
with dia as (
  select momento::date as fecha, sum(unidades * precio * (1 - descuento)) / 1.21 as ventas
  from pedidos join lineas using (pedido_id)
  where tienda_id = 1 group by 1)
select fecha, round(ventas) as ventas,
       round(avg(ventas) over (order by fecha rows between 6 preceding and current row)) as siete_filas,
       round(sum(ventas) over (order by fecha range between interval '6 days' preceding and current row)) as siete_dias
from dia
order by fecha desc
limit 4;
