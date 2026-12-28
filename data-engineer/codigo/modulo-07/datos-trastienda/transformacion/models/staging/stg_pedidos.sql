-- Un pedido por fila: la última versión que llegó en los ficheros, con tipos y sin cadenas vacías.
with versiones as (
    select
        pedido_id::bigint                            as pedido_id,
        nullif(cliente_id, '')::bigint               as cliente_id,
        tienda_id::smallint                          as tienda_id,
        coalesce(canal, canal_venta)                 as canal,
        estado,
        nullif(cupon, '')                            as cupon,
        coalesce(try_strptime(creado_en, '%Y-%m-%d %H:%M:%S'),
                 try_strptime(creado_en, '%d/%m/%Y %H:%M:%S'))      as creado_en,
        coalesce(try_strptime(actualizado_en, '%Y-%m-%d %H:%M:%S'),
                 try_strptime(actualizado_en, '%d/%m/%Y %H:%M:%S')) as actualizado_en,
        _fichero
    from {{ source('raw', 'ficheros_pedidos') }}
)

select
    pedido_id,
    cliente_id,
    tienda_id,
    canal,
    estado,
    cupon,
    creado_en,
    creado_en::date as creado_el,
    actualizado_en
from versiones
qualify row_number() over (partition by pedido_id order by actualizado_en desc, _fichero desc) = 1
