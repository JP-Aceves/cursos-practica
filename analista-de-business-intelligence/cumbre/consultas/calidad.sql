-- Comprobaciones antes de publicar. Cada fila tiene que dar cero.
set search_path to bi, origen;
select 'Líneas que no llegaron a la estrella' as comprobacion,
       (select count(*) from lineas) - (select count(*) from hechos_ventas) as fallos
union all
select 'Meses y tiendas que no cuadran con contabilidad',
       (select count(*) from contabilidad c
        join (select mes, tienda_id, sum(importe) as importe
              from hechos_ventas join dim_fecha using (fecha) group by 1, 2) v using (mes, tienda_id)
        where abs(c.ventas - v.importe) > 50)
union all
select 'Días con visitas y sin ventas',
       (select count(*) from hechos_visitas v
        where not exists (select from hechos_ventas h
                          where h.fecha = v.fecha and h.tienda_id = v.tienda_id))
union all
select 'Productos con dos categorías el mismo día',
       (select count(*) from dim_producto a join dim_producto b using (producto_id)
        where a.producto_clave < b.producto_clave and a.desde <= b.hasta and b.desde <= a.hasta)
union all
select 'Devoluciones anteriores a su venta',
       (select count(*) from hechos_devoluciones where fecha < fecha_venta)
union all
select 'Días de retraso de la última carga',
       (select '2026-11-30'::date - max(fecha) from hechos_ventas);
