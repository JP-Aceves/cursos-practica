-- La estrella: cuatro dimensiones y cuatro tablas de hechos. Importes sin IVA.
drop schema if exists bi cascade;
create schema bi;
set search_path to bi, origen;

create table dim_fecha as
select d::date as fecha,
       extract(year from d)::int as anio,
       extract(month from d)::int as mes_num,
       date_trunc('month', d)::date as mes,
       extract(isodow from d)::int as dia_semana,
       d::date in ('2025-11-28', '2025-11-29', '2026-11-27', '2026-11-28') as black_friday
from generate_series('2025-01-01'::date, '2026-12-31', interval '1 day') as d;
alter table dim_fecha add primary key (fecha);

create table dim_tienda as
select tienda_id, nombre, ciudad, zona, apertura,
       case when ciudad = 'Web' then 'Web' else 'Tienda' end as canal,
       apertura < '2025-01-01' as comparable
from tiendas;
alter table dim_tienda add primary key (tienda_id);

create table dim_cliente as
select cliente_id, alta, ciudad, canal as canal_alta, date_trunc('month', alta)::date as cohorte
from clientes
union all
select 0, null, 'Sin identificar', 'sin tarjeta', null;
alter table dim_cliente add primary key (cliente_id);

-- Productos con historia: cada cambio de categoría cierra una fila y abre otra.
create table dim_producto (
  producto_clave int generated always as identity primary key,
  producto_id int not null, nombre text not null, categoria text not null,
  desde date not null, hasta date not null, actual boolean not null);
insert into dim_producto (producto_id, nombre, categoria, desde, hasta, actual)
select producto_id, nombre, coalesce(c.antes, p.categoria), '2025-01-01',
       coalesce(c.fecha - 1, '9999-12-31'), c.fecha is null
from productos p left join cambios c using (producto_id)
union all
select producto_id, nombre, c.despues, c.fecha, '9999-12-31', true
from productos p join cambios c using (producto_id)
order by producto_id, 4;

create table hechos_ventas as
select p.pedido_id, l.linea, p.momento::date as fecha, p.tienda_id,
       coalesce(p.cliente_id, 0) as cliente_id, d.producto_clave, l.unidades,
       round(l.unidades * l.precio / 1.21, 2) as importe_tarifa,
       round(l.unidades * l.precio * (1 - l.descuento) / 1.21, 2) as importe,
       round(l.unidades * c.coste, 2) as coste
from pedidos p
join lineas l using (pedido_id)
join productos c using (producto_id)
join dim_producto d on d.producto_id = l.producto_id
                   and p.momento::date between d.desde and d.hasta;
alter table hechos_ventas add primary key (pedido_id, linea);

create table hechos_devoluciones as
select dv.devolucion_id, dv.fecha, v.fecha as fecha_venta, v.pedido_id, v.linea,
       v.tienda_id, v.cliente_id, v.producto_clave, dv.unidades,
       round(v.importe * dv.unidades / v.unidades, 2) as importe,
       round(v.coste * dv.unidades / v.unidades, 2) as coste
from devoluciones dv
join hechos_ventas v using (pedido_id, linea);
alter table hechos_devoluciones add primary key (devolucion_id);

create table hechos_visitas as select fecha, tienda_id, visitas from visitas;
create table hechos_objetivos as select mes, tienda_id, objetivo from objetivos;
create table hechos_existencias as
select e.fecha, e.tienda_id, d.producto_clave, e.unidades
from existencias e
join dim_producto d on d.producto_id = e.producto_id and e.fecha between d.desde and d.hasta;

create index on hechos_ventas (fecha);
create index on hechos_ventas (tienda_id);
create index on hechos_ventas (producto_clave);
analyze;
