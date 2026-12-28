-- Ventas por día y tienda, sin los pedidos cancelados. Importes en céntimos.
select
    f.fecha,
    t.tienda_id,
    t.nombre as tienda,
    count(distinct l.pedido_id)::bigint  as pedidos,
    sum(l.cantidad)::bigint              as unidades,
    sum(l.importe_centimos)::bigint      as importe_centimos,
    {{ centimos_a_euros('sum(l.importe_centimos)') }}::decimal(14, 2) as importe_euros
from {{ ref('fct_lineas_pedido') }} as l
inner join {{ ref('dim_fecha') }} as f using (fecha_sk)
inner join {{ ref('dim_tienda') }} as t using (tienda_id)
inner join {{ ref('dim_estado_pedido') }} as e using (estado_sk)
where e.estado <> 'cancelado'
group by 1, 2, 3
