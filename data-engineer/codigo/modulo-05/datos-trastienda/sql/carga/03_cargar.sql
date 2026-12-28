-- Se ejecuta con: psql -v ON_ERROR_STOP=1 -1 -f 03_cargar.sql
-- (-1 = una sola transacción: o entra todo o no entra nada)
INSERT INTO pedidos
SELECT DISTINCT
       pedido_id::bigint,
       nullif(cliente_id, '')::bigint,
       tienda_id::smallint,
       canal,
       estado,
       creado_en::timestamp,
       actualizado_en::timestamp
FROM stg_pedidos;

INSERT INTO rechazos_lineas
SELECT DISTINCT *,
       CASE WHEN cantidad !~ '^[0-9]+$'                      THEN 'cantidad no entera'
            WHEN precio_unitario ~ '^-'                      THEN 'precio negativo'
            WHEN precio_unitario !~ '^[0-9]+\.[0-9]{2}$'     THEN 'precio sin formato euros.centimos'
            WHEN descuento !~ '^[0-9]+\.[0-9]{2}$'           THEN 'descuento sin formato euros.centimos'
       END
FROM stg_lineas
WHERE cantidad !~ '^[0-9]+$'
   OR precio_unitario !~ '^[0-9]+\.[0-9]{2}$'
   OR descuento !~ '^[0-9]+\.[0-9]{2}$';

INSERT INTO lineas_pedido
SELECT DISTINCT
       pedido_id::bigint,
       linea::smallint,
       producto_id::integer,
       cantidad::integer,
       round(precio_unitario::numeric * 100)::bigint,
       round(descuento::numeric * 100)::bigint
FROM stg_lineas
WHERE cantidad ~ '^[0-9]+$'
  AND precio_unitario ~ '^[0-9]+\.[0-9]{2}$'
  AND descuento ~ '^[0-9]+\.[0-9]{2}$';
