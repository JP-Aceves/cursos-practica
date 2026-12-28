-- Lo que stg_lineas_pedido no deja pasar, con su motivo: nada se pierde sin que se pueda contar.
select distinct
    r.pedido_id::bigint as pedido_id,
    r.linea::smallint   as linea,
    r.cantidad,
    r.precio_unitario,
    r.descuento,
    case
        when not regexp_matches(r.cantidad, '^[0-9]+$') then 'cantidad no entera'
        when regexp_matches(r.precio_unitario, '^-') then 'precio negativo'
        when not regexp_matches(r.precio_unitario, '^[0-9]+\.[0-9]{2}$') then 'precio sin formato euros.centimos'
        else 'descuento sin formato euros.centimos'
    end as motivo
from {{ source('raw', 'ficheros_lineas_pedido') }} as r
where (not regexp_matches(r.cantidad, '^[0-9]+$')
       or not regexp_matches(r.precio_unitario, '^[0-9]+\.[0-9]{2}$')
       or not regexp_matches(r.descuento, '^[0-9]+\.[0-9]{2}$'))
  and not exists (
      select 1 from {{ ref('stg_lineas_pedido') }} as s
      where s.pedido_id = r.pedido_id::bigint and s.linea = r.linea::smallint
  )
