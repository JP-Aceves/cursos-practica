{{ config(
    materialized='incremental',
    unique_key=['pedido_id', 'linea'],
    incremental_strategy='delete+insert',
    on_schema_change='append_new_columns'
) }}

select
    l.pedido_id,
    l.linea,
    strftime(p.creado_el, '%Y%m%d')::integer                        as fecha_sk,
    coalesce(c.cliente_sk, case when p.cliente_id is null then '-1' else '-2' end) as cliente_sk,
    p.tienda_id,
    coalesce(pr.producto_sk, -1)                                    as producto_sk,
    e.estado_sk,
    l.cantidad,
    l.precio_unitario_centimos,
    l.descuento_centimos,
    l.cantidad * l.precio_unitario_centimos - l.descuento_centimos  as importe_centimos,
    p.actualizado_en                                                as pedido_actualizado_en
from {{ ref('stg_lineas_pedido') }} as l
inner join {{ ref('stg_pedidos') }} as p using (pedido_id)
inner join {{ ref('dim_estado_pedido') }} as e on e.estado = p.estado
left join {{ ref('dim_cliente') }} as c
    on c.cliente_id = p.cliente_id and c.valido_desde <= p.creado_el and p.creado_el < c.valido_hasta
left join {{ ref('dim_producto') }} as pr on pr.producto_id = l.producto_id
{% if is_incremental() %}
-- Con la tabla vacía (tras un build --empty) el máximo es NULL: el coalesce hace que se cargue todo.
where p.actualizado_en >= coalesce(
    (select max(pedido_actualizado_en) from {{ this }}) - interval 3 day,
    timestamp '1900-01-01'
)
{% endif %}
