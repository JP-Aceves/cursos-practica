-- La última versión de cada pedido de la tabla de carga, ya con tipos.
CREATE OR REPLACE VIEW v_stg_ultimo AS
WITH ordenados AS (
    SELECT pedido_id::bigint AS pedido_id,
           nullif(cliente_id, '')::bigint AS cliente_id,
           tienda_id::smallint AS tienda_id,
           canal,
           estado,
           creado_en::timestamp AS creado_en,
           actualizado_en::timestamp AS actualizado_en,
           row_number() OVER (PARTITION BY pedido_id
                              ORDER BY actualizado_en DESC, estado) AS rn
    FROM stg_pedidos
)
SELECT pedido_id, cliente_id, tienda_id, canal, estado, creado_en, actualizado_en
FROM ordenados
WHERE rn = 1;
