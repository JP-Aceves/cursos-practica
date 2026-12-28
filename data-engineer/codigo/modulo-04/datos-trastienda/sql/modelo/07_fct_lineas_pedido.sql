-- Grano: una fila por línea de pedido, clave (pedido_id, linea). Cada fila apunta a la versión del
-- cliente que estaba vigente el día del pedido (día de Madrid).
CREATE OR REPLACE TABLE fct_lineas_pedido AS
WITH base AS (
    SELECT l.pedido_id, l.linea, p.cliente_id, p.tienda_id, p.estado, l.producto_id,
           timezone('Europe/Madrid', p.creado_en)::DATE AS fecha,
           l.cantidad, l.precio_unitario_centimos, l.descuento_centimos
    FROM o_lineas_pedido AS l
    JOIN o_pedidos AS p USING (pedido_id)
)
SELECT b.pedido_id,
       b.linea,
       strftime(b.fecha, '%Y%m%d')::INTEGER AS fecha_sk,
       coalesce(c.cliente_sk, CASE WHEN b.cliente_id IS NULL THEN -1 ELSE -2 END) AS cliente_sk,
       t.tienda_sk,
       coalesce(pr.producto_sk, -1)         AS producto_sk,
       e.estado_sk,
       b.cantidad,
       b.precio_unitario_centimos,
       b.descuento_centimos,
       b.cantidad * b.precio_unitario_centimos - b.descuento_centimos AS importe_centimos
FROM base AS b
LEFT JOIN dim_cliente AS c
       ON c.cliente_id = b.cliente_id AND c.valido_desde <= b.fecha AND b.fecha < c.valido_hasta
JOIN dim_tienda AS t USING (tienda_id)
LEFT JOIN dim_producto AS pr ON pr.producto_id = b.producto_id
JOIN dim_estado_pedido AS e USING (estado);
