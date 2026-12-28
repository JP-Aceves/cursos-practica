-- Cada categoría con su ruta de tres niveles. Las del ciclo sembrado no cuelgan de ninguna raíz y no salen.
with recursive ruta as (
    select categoria_id, nombre as nivel1, null::varchar as nivel2, null::varchar as nivel3, 1 as nivel
    from {{ ref('categorias') }}
    where categoria_padre_id is null
    union all
    select h.categoria_id,
           r.nivel1,
           case when r.nivel = 1 then h.nombre else r.nivel2 end,
           case when r.nivel = 2 then h.nombre end,
           r.nivel + 1
    from {{ ref('categorias') }} as h
    inner join ruta as r on h.categoria_padre_id = r.categoria_id
)

select categoria_id, nivel1, nivel2, nivel3
from ruta
