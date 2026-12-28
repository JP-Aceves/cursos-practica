-- Lee la vista entrada_clientes (una fila por cliente cambiado, con el día del cambio).
BEGIN TRANSACTION;

-- 1. Cierra la versión vigente de quien ha cambiado de ciudad o de código postal.
UPDATE dim_cliente AS d
SET valido_hasta = e.cambiado_el, es_actual = false
FROM entrada_clientes AS e
WHERE d.cliente_id = e.cliente_id
  AND d.es_actual
  AND (d.ciudad, d.codigo_postal) IS DISTINCT FROM (e.ciudad, e.codigo_postal);

-- 2. Abre una versión nueva para quien no tiene ninguna vigente: los nuevos y los recién cerrados.
INSERT INTO dim_cliente (cliente_id, ciudad, codigo_postal, valido_desde, valido_hasta, es_actual)
SELECT e.cliente_id, e.ciudad, e.codigo_postal,
       CASE WHEN EXISTS (SELECT 1 FROM dim_cliente AS x WHERE x.cliente_id = e.cliente_id)
            THEN e.cambiado_el ELSE DATE '1900-01-01' END,
       DATE '9999-12-31', true
FROM entrada_clientes AS e
WHERE NOT EXISTS (
    SELECT 1 FROM dim_cliente AS d WHERE d.cliente_id = e.cliente_id AND d.es_actual
);

COMMIT;
