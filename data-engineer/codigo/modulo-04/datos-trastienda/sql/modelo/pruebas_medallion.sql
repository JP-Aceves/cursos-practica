-- Cada prueba es una consulta que debe devolver cero filas.

-- prueba: toda línea de bronze está en silver o en los rechazos
SELECT DISTINCT b.pedido_id, b.linea
FROM read_parquet('lake/raw/ficheros/lineas_pedido/*/*.parquet') AS b
WHERE NOT EXISTS (SELECT 1 FROM silver.lineas_pedido AS s
                  WHERE s.pedido_id = b.pedido_id::BIGINT AND s.linea = b.linea::SMALLINT)
  AND NOT EXISTS (SELECT 1 FROM silver.rechazos_lineas AS r
                  WHERE r.pedido_id = b.pedido_id AND r.linea = b.linea);

-- prueba: silver tiene un solo pedido por pedido_id
SELECT pedido_id FROM silver.pedidos GROUP BY pedido_id HAVING count(*) > 1;

-- prueba: gold tiene todas las líneas de los pedidos nuevos de silver y de los rechazos
SELECT pedido_id, linea FROM (
    SELECT l.pedido_id, l.linea FROM silver.lineas_pedido AS l
    JOIN silver.pedidos AS p USING (pedido_id) WHERE p.creado_en >= '2026-11-01'
    UNION
    SELECT r.pedido_id::BIGINT, r.linea::SMALLINT FROM silver.rechazos_lineas AS r
    JOIN silver.pedidos AS p ON p.pedido_id = r.pedido_id::BIGINT WHERE p.creado_en >= '2026-11-01'
) AS u
WHERE NOT EXISTS (SELECT 1 FROM fct_lineas_pedido AS f WHERE f.pedido_id = u.pedido_id AND f.linea = u.linea);

-- prueba: silver y los rechazos tienen todas las líneas de gold desde el 2026-11-01
SELECT f.pedido_id, f.linea
FROM fct_lineas_pedido AS f
WHERE f.fecha_sk >= 20261101
  AND NOT EXISTS (SELECT 1 FROM silver.lineas_pedido AS s WHERE s.pedido_id = f.pedido_id AND s.linea = f.linea)
  AND NOT EXISTS (SELECT 1 FROM silver.rechazos_lineas AS r
                  WHERE r.pedido_id::BIGINT = f.pedido_id AND r.linea::SMALLINT = f.linea);
