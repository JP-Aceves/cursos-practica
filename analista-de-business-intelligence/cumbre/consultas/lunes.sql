-- La semana cerrada (lunes a domingo) contra la misma del año pasado, 364 días antes.
set search_path to bi;
with semana as (
  select date '2026-11-23' as ini, date '2026-11-29' as fin),
v as (
  select t.nombre, t.canal, h.fecha >= s.ini as esta,
         sum(importe) as importe, count(distinct pedido_id) as pedidos,
         sum(importe) - sum(coste) as margen
  from hechos_ventas h join dim_tienda t using (tienda_id) cross join semana s
  where fecha between s.ini and s.fin or fecha between s.ini - 364 and s.fin - 364
  group by 1, 2, 3),
g as (
  select t.nombre, h.fecha >= s.ini as esta, sum(visitas) as visitas
  from hechos_visitas h join dim_tienda t using (tienda_id) cross join semana s
  where fecha between s.ini and s.fin or fecha between s.ini - 364 and s.fin - 364
  group by 1, 2),
j as (select * from v join g using (nombre, esta))
select coalesce(nombre, canal, 'Total') as donde,
       sum(importe) filter (where esta) as ventas,
       round(100 * (sum(importe) filter (where esta)
                    / nullif(sum(importe) filter (where not esta), 0) - 1), 1) as anual,
       round(100.0 * sum(pedidos) filter (where esta) / sum(visitas) filter (where esta), 2) as conv,
       round(100.0 * sum(pedidos) filter (where not esta)
             / nullif(sum(visitas) filter (where not esta), 0), 2) as conv_antes,
       round(100 * sum(margen) filter (where esta) / sum(importe) filter (where esta), 1) as margen
from j
group by grouping sets ((), (canal), (canal, nombre))
order by grouping(canal) desc, grouping(nombre) desc, canal, ventas desc;
