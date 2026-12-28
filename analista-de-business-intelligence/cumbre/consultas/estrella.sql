-- Ventas netas y margen por canal y categoría, con la estrella.
set search_path to bi;
with v as (
  select t.canal, p.categoria, sum(importe) as brutas, sum(coste) as coste
  from hechos_ventas join dim_fecha f using (fecha)
  join dim_tienda t using (tienda_id) join dim_producto p using (producto_clave)
  where f.mes = '2026-10-01' group by 1, 2),
d as (
  select t.canal, p.categoria, sum(importe) as devuelto
  from hechos_devoluciones join dim_fecha f using (fecha)
  join dim_tienda t using (tienda_id) join dim_producto p using (producto_clave)
  where f.mes = '2026-10-01' group by 1, 2)
select canal, categoria, round(brutas) as brutas, round(devuelto) as devuelto,
       round(brutas - devuelto) as netas, round(100 * devuelto / brutas, 1) as pct_devuelto,
       round(100 * (brutas - coste) / brutas, 1) as pct_margen
from v join d using (canal, categoria)
where categoria in ('Calzado', 'Ropa', 'Mochilas')
order by canal, brutas desc;
