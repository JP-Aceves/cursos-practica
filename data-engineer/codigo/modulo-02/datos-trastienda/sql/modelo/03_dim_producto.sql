-- Producto con su categoría aplanada en tres niveles (la estrella no tiene copo de nieve).
-- Las categorías del ciclo sembrado no cuelgan de ninguna raíz: quedan «Sin clasificar».
CREATE OR REPLACE TABLE dim_producto AS
WITH RECURSIVE ruta AS (
    SELECT categoria_id, nombre AS nivel1, NULL::VARCHAR AS nivel2, NULL::VARCHAR AS nivel3, 1 AS nivel
    FROM o_categorias
    WHERE categoria_padre_id IS NULL
    UNION ALL
    SELECT h.categoria_id, r.nivel1,
           CASE WHEN r.nivel = 1 THEN h.nombre ELSE r.nivel2 END,
           CASE WHEN r.nivel = 2 THEN h.nombre END,
           r.nivel + 1
    FROM o_categorias AS h
    JOIN ruta AS r ON h.categoria_padre_id = r.categoria_id
)
SELECT row_number() OVER (ORDER BY p.producto_id)::INTEGER AS producto_sk,
       p.producto_id,
       p.sku,
       p.nombre,
       coalesce(r.nivel1, 'Sin clasificar') AS categoria,
       coalesce(r.nivel2, 'Sin clasificar') AS subcategoria,
       coalesce(r.nivel3, 'Sin clasificar') AS tipo_producto,
       p.activo
FROM o_productos AS p
LEFT JOIN ruta AS r USING (categoria_id)
UNION ALL
SELECT -1, NULL, NULL, 'Producto desconocido', 'Desconocido', 'Desconocido', 'Desconocido', NULL;
