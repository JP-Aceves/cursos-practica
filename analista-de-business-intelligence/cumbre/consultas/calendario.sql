-- La misma semana el año pasado: 364 días atrás cae en el mismo día de la semana.
set search_path to origen;
with dia as (
  select momento::date as fecha, sum(unidades * precio * (1 - descuento)) / 1.21 as importe
  from pedidos join lineas using (pedido_id)
  where tienda_id <= 5
  group by 1)
select h.fecha, to_char(h.fecha, 'ID') as dia_semana, round(h.importe) as ventas,
       round(f.importe) as misma_fecha, round(s.importe) as mismo_dia_semana
from dia h
left join dia f on f.fecha = h.fecha - interval '1 year'
left join dia s on s.fecha = h.fecha - 364
where h.fecha between '2026-11-09' and '2026-11-15'
order by 1;
