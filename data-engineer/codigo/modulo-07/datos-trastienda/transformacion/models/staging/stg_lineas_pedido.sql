-- Una línea por (pedido_id, linea), con importes en céntimos. Lo que no cumple el formato va a stg_lineas_rechazadas.
select
    pedido_id::bigint                                     as pedido_id,
    linea::smallint                                       as linea,
    producto_id::integer                                  as producto_id,
    cantidad::integer                                     as cantidad,
    round(precio_unitario::decimal(12, 2) * 100)::bigint  as precio_unitario_centimos,
    round(descuento::decimal(12, 2) * 100)::bigint        as descuento_centimos
from {{ source('raw', 'ficheros_lineas_pedido') }}
where regexp_matches(cantidad, '^[0-9]+$')
  and regexp_matches(precio_unitario, '^[0-9]+\.[0-9]{2}$')
  and regexp_matches(descuento, '^[0-9]+\.[0-9]{2}$')
qualify row_number() over (partition by pedido_id, linea order by _fichero desc) = 1
