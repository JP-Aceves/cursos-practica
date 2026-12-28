-- Punto de partida de las tres preguntas del proyecto final. Enero a octubre: las devoluciones ya han llegado.
set search_path to bi;

-- A. Madrid Norte: visitas por día de la semana, septiembre a noviembre contra el año pasado.
select dia_semana, sum(visitas) filter (where anio = 2026) as visitas,
       sum(visitas) filter (where anio = 2025) as antes,
       round(100.0 * sum(visitas) filter (where anio = 2026) / sum(visitas) filter (where anio = 2025) - 100, 1) as cambio
from hechos_visitas join dim_fecha using (fecha) join dim_tienda using (tienda_id)
where nombre = 'Cumbre Madrid Norte' and mes_num between 9 and 11
group by 1 order by 1;

-- B. Lo que queda de cada categoría en la web después de devoluciones.
with v as (
  select canal, categoria, sum(importe) as ventas, sum(importe - coste) as margen
  from hechos_ventas join dim_tienda using (tienda_id) join dim_producto using (producto_clave)
  where fecha between '2026-01-01' and '2026-10-31' group by 1, 2),
d as (
  select canal, categoria, sum(importe) as devuelto, sum(importe - coste) as margen_devuelto, count(*) as paquetes
  from hechos_devoluciones h join dim_tienda using (tienda_id) join dim_producto using (producto_clave)
  where fecha_venta between '2026-01-01' and '2026-10-31' group by 1, 2)
select canal, categoria, round(ventas) as ventas, round(100 * devuelto / ventas, 1) as pct_devuelto, paquetes,
       round(margen - margen_devuelto) as margen_neto,
       round((margen - margen_devuelto) / paquetes, 2) as margen_por_devolucion
from v join d using (canal, categoria) where categoria in ('Calzado', 'Ropa') order by 1, 2;

-- C. Bilbao desde que abrió, mes a mes, contra su objetivo.
select v.mes, round(v.importe) as ventas, o.objetivo, round(100 * v.importe / o.objetivo) as cumple
from (select mes, tienda_id, sum(importe) as importe
      from hechos_ventas join dim_fecha using (fecha) group by 1, 2) v
join hechos_objetivos o using (mes, tienda_id) join dim_tienda using (tienda_id)
where nombre = 'Cumbre Bilbao' order by 1;
