-- Cinco pruebas de cero filas sobre la tabla de carga. Cada consulta devuelve las filas
-- que incumplen la regla: si sale alguna, la prueba falla.
-- Uso: psql -v pedidos_origen=188 -v lineas_origen=481 -f pruebas.sql

\echo P1 unicidad: claves repetidas en la carga
SELECT 'pedidos' AS tabla, pedido_id AS clave, count(*) AS veces
FROM stg_pedidos
GROUP BY pedido_id
HAVING count(*) > 1
UNION ALL
SELECT 'lineas', pedido_id || '-' || linea, count(*)
FROM stg_lineas
GROUP BY pedido_id, linea
HAVING count(*) > 1;

\echo P2 nulos: columnas obligatorias vacias
SELECT 'pedidos' AS tabla, pedido_id AS clave
FROM stg_pedidos
WHERE nullif(pedido_id, '') IS NULL OR nullif(tienda_id, '') IS NULL
   OR nullif(canal, '') IS NULL OR nullif(estado, '') IS NULL
   OR nullif(creado_en, '') IS NULL OR nullif(actualizado_en, '') IS NULL
UNION ALL
SELECT 'lineas', pedido_id || '-' || linea
FROM stg_lineas
WHERE nullif(pedido_id, '') IS NULL OR nullif(linea, '') IS NULL OR nullif(producto_id, '') IS NULL
   OR nullif(cantidad, '') IS NULL OR nullif(precio_unitario, '') IS NULL
   OR nullif(descuento, '') IS NULL;

\echo P3 rangos y formato: cantidad entera positiva, importes en euros con punto y sin signo
SELECT pedido_id, linea, cantidad, precio_unitario, descuento
FROM stg_lineas
WHERE cantidad !~ '^[1-9][0-9]*$'
   OR precio_unitario !~ '^[0-9]+\.[0-9]{2}$'
   OR descuento !~ '^[0-9]+\.[0-9]{2}$';

\echo P4 huerfanos: lineas cuyo pedido no esta en la carga
SELECT DISTINCT l.pedido_id
FROM stg_lineas AS l
WHERE NOT EXISTS (SELECT 1 FROM stg_pedidos AS p WHERE p.pedido_id = l.pedido_id);

\echo P5 cuadre con el origen: filas distintas de la carga frente al recuento del origen
SELECT 'pedidos' AS tabla, :pedidos_origen AS origen, count(DISTINCT pedido_id) AS carga
FROM stg_pedidos
HAVING count(DISTINCT pedido_id) <> :pedidos_origen
UNION ALL
SELECT 'lineas', :lineas_origen, count(*)
FROM (SELECT DISTINCT pedido_id, linea FROM stg_lineas) AS distintas
HAVING count(*) <> :lineas_origen;
