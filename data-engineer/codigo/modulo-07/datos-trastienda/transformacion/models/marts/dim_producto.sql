select
    row_number() over (order by p.producto_id)::integer as producto_sk,
    p.producto_id,
    p.sku,
    p.nombre,
    coalesce(c.nivel1, 'Sin clasificar') as categoria,
    coalesce(c.nivel2, 'Sin clasificar') as subcategoria,
    coalesce(c.nivel3, 'Sin clasificar') as tipo_producto,
    p.activo
from {{ ref('stg_productos') }} as p
left join {{ ref('int_categorias_planas') }} as c using (categoria_id)
union all
select -1, null, null, 'Producto desconocido', 'Desconocido', 'Desconocido', 'Desconocido', null
