-- Carga idempotente de lo que haya en stg_pedidos: se puede ejecutar dos veces.
WITH cargado AS (
    MERGE INTO pedidos AS d
    USING v_stg_ultimo AS o
       ON d.pedido_id = o.pedido_id
    WHEN MATCHED AND o.actualizado_en > d.actualizado_en THEN
        UPDATE SET cliente_id = o.cliente_id, tienda_id = o.tienda_id, canal = o.canal,
                   estado = o.estado, creado_en = o.creado_en,
                   actualizado_en = o.actualizado_en
    WHEN NOT MATCHED THEN
        INSERT (pedido_id, cliente_id, tienda_id, canal, estado, creado_en, actualizado_en)
        VALUES (o.pedido_id, o.cliente_id, o.tienda_id, o.canal, o.estado,
                o.creado_en, o.actualizado_en)
    RETURNING merge_action() AS accion
)
SELECT accion, count(*) AS filas
FROM cargado
GROUP BY accion
ORDER BY accion;

SELECT count(*) AS filas,
       sum(pedido_id) AS suma_ids,
       left(md5(string_agg(p::text, '|' ORDER BY pedido_id)), 10) AS huella
FROM pedidos AS p;
