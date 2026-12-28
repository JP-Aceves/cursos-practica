-- Las tiendas que ya existían el año pasado, aparte de la nueva y de la web.
set search_path to origen;
select case when tienda_id = 7 then 'Web'
            when apertura >= '2025-01-01' then 'Tienda nueva'
            else 'Tiendas de siempre' end as grupo,
       round(sum(importe) filter (where anio = 2025)) as nov_2025,
       round(sum(importe) filter (where anio = 2026)) as nov_2026,
       round(100 * (sum(importe) filter (where anio = 2026)
                    / sum(importe) filter (where anio = 2025) - 1), 1) as cambio
from (select tienda_id, extract(year from momento) as anio,
             unidades * precio * (1 - descuento) / 1.21 as importe
      from pedidos join lineas using (pedido_id)
      where extract(month from momento) = 11) as v
join tiendas using (tienda_id)
group by rollup (1)
order by 1;
