with tipado as (
    select
        producto_id::integer          as producto_id,
        sku,
        nombre,
        categoria_id::integer         as categoria_id,
        precio_centimos::bigint       as precio_centimos,
        activo::boolean               as activo,
        actualizado_en::timestamptz   as actualizado_en
    from {{ source('raw', 'operativa_productos') }}
)

select
    producto_id,
    sku,
    nombre,
    categoria_id,
    precio_centimos,
    activo,
    timezone('UTC', actualizado_en) as actualizado_en
from tipado
qualify row_number() over (partition by producto_id order by actualizado_en desc) = 1
