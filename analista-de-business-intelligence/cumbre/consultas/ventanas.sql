-- Cada mes con el anterior, el del año pasado, lo que va de año y la media de tres meses.
set search_path to origen;
with mes as (
  select date_trunc('month', momento)::date as mes,
         round(sum(unidades * precio * (1 - descuento) / 1.21)) as ventas
  from pedidos join lineas using (pedido_id)
  group by 1)
select mes, ventas,
       lag(ventas) over m as mes_anterior,
       lag(ventas, 12) over m as hace_un_anio,
       round(100 * (ventas / lag(ventas, 12) over m - 1), 1) as cambio,
       sum(ventas) over (partition by extract(year from mes) order by mes) as en_el_anio,
       round(avg(ventas) over (order by mes rows between 2 preceding and current row)) as media_3
from mes
window m as (order by mes)
order by mes desc
limit 6;
