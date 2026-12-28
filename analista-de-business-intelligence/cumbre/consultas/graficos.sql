-- Una consulta por pregunta. Cada fila es una barra o un punto, ya en su orden.
set search_path to bi;

-- 1. ¿Cuál es mayor?
select nombre, round(sum(importe)) as ventas
from hechos_ventas join dim_tienda using (tienda_id)
where fecha between '2026-11-01' and '2026-11-30'
group by 1 order by 2 desc;

-- 2. ¿Cómo ha ido?
select f.mes, round(sum(importe)) as ventas
from hechos_ventas join dim_fecha f using (fecha)
group by 1 order by 1;

-- 3. ¿Van juntas? Un punto por día.
select v.fecha, v.visitas, round(h.ventas) as ventas
from (select fecha, sum(visitas) as visitas from hechos_visitas
      where tienda_id = 1 group by 1) as v
join (select fecha, sum(importe) as ventas from hechos_ventas
      where tienda_id = 1 group by 1) as h using (fecha)
where fecha >= '2026-09-01' order by 1;

-- 4. ¿Cómo se reparten? Pedidos por tramos de 50 euros.
select 50 * floor(total / 50) as desde, count(*) as pedidos
from (select pedido_id, sum(importe) as total from hechos_ventas
      where fecha between '2026-11-01' and '2026-11-30' group by 1) as p
group by 1 order by 1;
