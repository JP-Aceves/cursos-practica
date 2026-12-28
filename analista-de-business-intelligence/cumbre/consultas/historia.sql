-- La misma pregunta con la categoría de hoy y con la que tenía al venderse.
set search_path to bi, origen;
select d.mes, round(sum(importe) filter (where p.categoria = 'Escalada')) as con_la_de_hoy,
       round(sum(importe) filter (where h.categoria = 'Escalada')) as con_la_de_entonces
from hechos_ventas v
join dim_fecha d using (fecha)
join dim_producto h using (producto_clave)
join productos p on p.producto_id = h.producto_id
where d.mes between '2026-05-01' and '2026-08-01'
group by 1 order by 1;
