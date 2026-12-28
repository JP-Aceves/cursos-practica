-- Lo que calculan las medidas de Power BI, escrito en SQL para comprobarlas.
set search_path to bi;

-- 1. La matriz: cada celda es la misma suma con otros filtros.
select coalesce(canal, 'Total') as canal, sum(importe) filter (where anio = 2025) as "2025",
       sum(importe) filter (where anio = 2026) as "2026", sum(importe) as total
from hechos_ventas join dim_fecha using (fecha) join dim_tienda using (tienda_id)
where mes_num = 11
group by rollup (canal) order by grouping(canal), canal;

-- 2. Ventas, año pasado, cambio y peso, por canal, en noviembre de 2026.
with v as (
  select canal, sum(importe) filter (where anio = 2026) as ventas,
         sum(importe) filter (where anio = 2025) as anterior
  from hechos_ventas join dim_fecha using (fecha) join dim_tienda using (tienda_id)
  where mes_num = 11 group by 1)
select canal, ventas, anterior, round(100 * (ventas / nullif(anterior, 0) - 1), 1) as cambio,
       round(100 * ventas / sum(ventas) over (), 1) as peso
from v order by 1;

-- 3. Lo que va de año, hasta el 30 de noviembre.
select anio, sum(importe) as acumulado
from hechos_ventas join dim_fecha using (fecha)
where mes_num <= 11 group by 1 order by 1;
