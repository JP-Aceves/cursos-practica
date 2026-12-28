-- La última versión de cada cliente que dejó la base operativa. Nombre y email no entran: no hacen falta aquí.
with tipado as (
    select
        cliente_id::bigint                 as cliente_id,
        ciudad,
        codigo_postal,
        creado_en::timestamptz             as creado_en,
        actualizado_en::timestamptz        as actualizado_en
    from {{ source('raw', 'operativa_clientes') }}
)

select
    cliente_id,
    ciudad,
    codigo_postal,
    timezone('UTC', creado_en)                   as creado_en,
    timezone('UTC', actualizado_en)              as actualizado_en,
    timezone('Europe/Madrid', actualizado_en)::date as cambiado_el
from tipado
qualify row_number() over (partition by cliente_id order by actualizado_en desc) = 1
