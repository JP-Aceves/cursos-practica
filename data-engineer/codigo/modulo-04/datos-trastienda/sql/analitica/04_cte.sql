\echo a. Tres pasos con nombre
WITH octubre AS (
    SELECT tienda_id, importe_centimos
    FROM ventas_linea
    WHERE fecha >= '2026-10-01' AND fecha < '2026-11-01' AND estado = 'entregado'
),
por_tienda AS (
    SELECT tienda_id, sum(importe_centimos) AS ventas_centimos
    FROM octubre
    GROUP BY tienda_id
),
con_peso AS (
    SELECT tienda_id, ventas_centimos,
           round(100.0 * ventas_centimos / sum(ventas_centimos) OVER (), 1) AS pct
    FROM por_tienda
)
SELECT tienda_id, ventas_centimos, pct
FROM con_peso
ORDER BY ventas_centimos DESC
LIMIT 3;

\echo b. Recursiva: el camino de cada categoría desde su raíz
WITH RECURSIVE ruta AS (
    SELECT categoria_id, categoria_padre_id, nombre::text AS camino, 1 AS nivel
    FROM categorias
    WHERE categoria_padre_id IS NULL
    UNION ALL
    SELECT h.categoria_id, h.categoria_padre_id, r.camino || ' > ' || h.nombre, r.nivel + 1
    FROM categorias AS h
    JOIN ruta AS r ON h.categoria_padre_id = r.categoria_id
)
SELECT nivel, count(*) AS categorias
FROM ruta
GROUP BY nivel
ORDER BY nivel;

\echo c. Las categorías que la recursiva no alcanza
WITH RECURSIVE ruta AS (
    SELECT categoria_id
    FROM categorias
    WHERE categoria_padre_id IS NULL
    UNION ALL
    SELECT h.categoria_id
    FROM categorias AS h
    JOIN ruta AS r ON h.categoria_padre_id = r.categoria_id
)
SELECT c.categoria_id, c.nombre, c.categoria_padre_id
FROM categorias AS c
WHERE NOT EXISTS (SELECT 1 FROM ruta AS r WHERE r.categoria_id = c.categoria_id)
ORDER BY c.categoria_id;

\echo d. CYCLE: subir desde la categoría 23
WITH RECURSIVE sube AS (
    SELECT categoria_id, categoria_padre_id, 1 AS paso
    FROM categorias
    WHERE categoria_id = 23
    UNION ALL
    SELECT c.categoria_id, c.categoria_padre_id, s.paso + 1
    FROM categorias AS c
    JOIN sube AS s ON c.categoria_id = s.categoria_padre_id
) CYCLE categoria_id SET hay_ciclo USING recorrido
SELECT categoria_id, categoria_padre_id, paso, hay_ciclo
FROM sube
ORDER BY paso;
