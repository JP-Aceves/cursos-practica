-- Existencias: se suman entre tiendas, nunca entre meses.
set search_path to bi;
select 'Sumar los tres cierres' as como, sum(unidades) as unidades
from hechos_existencias where fecha between '2026-09-30' and '2026-11-30'
union all
select 'El último cierre', sum(unidades)
from hechos_existencias
where fecha = (select max(fecha) from hechos_existencias where fecha <= '2026-11-30')
union all
select 'La media de los tres cierres', round(avg(u))
from (select fecha, sum(unidades) as u from hechos_existencias
      where fecha between '2026-09-30' and '2026-11-30' group by 1) as c;
