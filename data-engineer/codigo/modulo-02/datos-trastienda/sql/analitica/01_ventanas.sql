-- Ventas por tienda y día (solo pedidos entregados).
CREATE OR REPLACE VIEW ventas_dia AS
SELECT fecha, tienda_id, sum(importe_centimos) AS ventas_centimos, count(DISTINCT pedido_id) AS pedidos
FROM ventas_linea
WHERE estado = 'entregado'
GROUP BY fecha, tienda_id;

\echo 1a. GROUP BY colapsa: una fila por tienda
SELECT tienda_id, sum(ventas_centimos) AS total_tienda
FROM ventas_dia
WHERE tienda_id IN (5, 8) AND fecha >= '2026-10-01' AND fecha < '2026-10-04'
GROUP BY tienda_id
ORDER BY tienda_id;

\echo 1b. OVER no colapsa: cada día conserva su fila
SELECT fecha, tienda_id, ventas_centimos,
       sum(ventas_centimos) OVER (PARTITION BY tienda_id) AS total_tienda
FROM ventas_dia
WHERE tienda_id IN (5, 8) AND fecha >= '2026-10-01' AND fecha < '2026-10-04'
ORDER BY tienda_id, fecha;

\echo 2. Peso de cada tienda en las ventas de su día
SELECT fecha, tienda_id, ventas_centimos,
       round(100.0 * ventas_centimos
             / sum(ventas_centimos) OVER (PARTITION BY fecha), 1) AS pct_del_dia
FROM ventas_dia
WHERE fecha = '2026-10-02'
ORDER BY tienda_id;

\echo 3. El marco por defecto frente a ROWS
SELECT fecha, tienda_id, ventas_centimos,
       sum(ventas_centimos) OVER (ORDER BY fecha) AS acum_defecto,
       sum(ventas_centimos) OVER (ORDER BY fecha
           ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS acum_filas
FROM ventas_dia
WHERE tienda_id <= 3 AND fecha IN ('2026-10-01', '2026-10-02')
ORDER BY fecha, tienda_id;

\echo 4. Ranking con empates: productos de la categoría 8 desde el 1 de octubre
SELECT producto_id, count(*) AS lineas,
       row_number() OVER (ORDER BY count(*) DESC, producto_id) AS fila,
       rank() OVER (ORDER BY count(*) DESC) AS rango,
       dense_rank() OVER (ORDER BY count(*) DESC) AS rango_denso
FROM ventas_linea
WHERE categoria_id = 8 AND fecha >= '2026-10-01'
GROUP BY producto_id
ORDER BY lineas DESC, producto_id
LIMIT 6;

\echo 5. Deduplicar: la fila más reciente de cada pedido
WITH ordenadas AS (
    SELECT *,
           row_number() OVER (PARTITION BY pedido_id
                              ORDER BY actualizado_en DESC, estado) AS rn
    FROM pedidos_versiones
)
SELECT count(*) AS filas, count(DISTINCT pedido_id) AS pedidos
FROM ordenadas
WHERE rn = 1;

\echo 6a. lag compara con la fila anterior
SELECT fecha, ventas_centimos,
       lag(ventas_centimos) OVER (ORDER BY fecha) AS fila_anterior
FROM ventas_dia
WHERE tienda_id = 8 AND fecha >= '2026-10-01' AND fecha < '2026-10-13'
ORDER BY fecha;

\echo 6b. Con el calendario completo, lag compara con el día anterior
SELECT d::date AS dia,
       coalesce(v.ventas_centimos, 0) AS ventas_centimos,
       lag(coalesce(v.ventas_centimos, 0)) OVER (ORDER BY d) AS dia_anterior
FROM generate_series(date '2026-10-01', date '2026-10-12',
                     interval '1 day') AS d
LEFT JOIN ventas_dia AS v
       ON v.fecha = d::date AND v.tienda_id = 8
ORDER BY dia;

\echo 7. Media móvil: siete filas frente a siete días
SELECT fecha, ventas_centimos,
       round(avg(ventas_centimos) OVER (ORDER BY fecha
           ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)) AS media_7_filas,
       round(avg(ventas_centimos) OVER (ORDER BY fecha
           RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW))
           AS media_7_dias
FROM ventas_dia
WHERE tienda_id = 8 AND fecha >= '2026-09-25' AND fecha < '2026-10-12'
ORDER BY fecha;

\echo 8. Una ventana no se filtra en WHERE: se envuelve
SELECT pedido_id, cliente_id, actualizado_en
FROM (
    SELECT pedido_id, cliente_id, actualizado_en,
           row_number() OVER (PARTITION BY cliente_id
                              ORDER BY actualizado_en DESC, pedido_id DESC) AS rn
    FROM pedidos_versiones
    WHERE cliente_id <> ''
) AS s
WHERE rn = 1
ORDER BY cliente_id::bigint
LIMIT 3;

\echo 9. ROLLUP con grouping()
SELECT CASE WHEN grouping(canal) = 1 THEN 'TOTAL' ELSE canal END AS canal,
       CASE WHEN grouping(categoria_id) = 1 THEN 'todas'
            ELSE coalesce(categoria_id::text, 'sin categoría') END AS categoria,
       count(*) AS lineas,
       sum(importe_centimos) AS importe_centimos
FROM ventas_linea
WHERE fecha >= '2026-10-01' AND (categoria_id IN (8, 27) OR categoria_id IS NULL)
GROUP BY ROLLUP (canal, categoria_id)
ORDER BY grouping(canal), canal, grouping(categoria_id), categoria_id;
