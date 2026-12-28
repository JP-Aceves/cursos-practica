-- Silver: tipos de verdad, sin repeticiones y con lo rechazado aparte y con su motivo.
CREATE SCHEMA IF NOT EXISTS silver;

CREATE OR REPLACE TABLE silver.pedidos AS
SELECT pedido_id::BIGINT                       AS pedido_id,
       nullif(cliente_id, '')::BIGINT          AS cliente_id,
       tienda_id::SMALLINT                     AS tienda_id,
       coalesce(canal, canal_venta)            AS canal,
       estado,
       nullif(cupon, '')                       AS cupon,
       creado_en::TIMESTAMP                    AS creado_en,
       actualizado_en::TIMESTAMP               AS actualizado_en
FROM read_parquet('lake/raw/ficheros/pedidos/*/*.parquet', union_by_name = true)
QUALIFY row_number() OVER (PARTITION BY pedido_id ORDER BY actualizado_en DESC, _fichero DESC) = 1;

CREATE OR REPLACE TABLE silver.lineas_pedido AS
SELECT pedido_id::BIGINT AS pedido_id,
       linea::SMALLINT   AS linea,
       producto_id::INTEGER AS producto_id,
       cantidad::INTEGER AS cantidad,
       round(precio_unitario::DECIMAL(12, 2) * 100)::BIGINT AS precio_unitario_centimos,
       round(descuento::DECIMAL(12, 2) * 100)::BIGINT       AS descuento_centimos
FROM read_parquet('lake/raw/ficheros/lineas_pedido/*/*.parquet')
WHERE cantidad ~ '^[0-9]+$'
  AND precio_unitario ~ '^[0-9]+\.[0-9]{2}$'
  AND descuento ~ '^[0-9]+\.[0-9]{2}$'
QUALIFY row_number() OVER (PARTITION BY pedido_id, linea ORDER BY _fichero DESC) = 1;

CREATE OR REPLACE TABLE silver.rechazos_lineas AS
SELECT DISTINCT r.pedido_id, r.linea, r.cantidad, r.precio_unitario, r.descuento,
       CASE WHEN r.cantidad !~ '^[0-9]+$'                  THEN 'cantidad no entera'
            WHEN r.precio_unitario ~ '^-'                  THEN 'precio negativo'
            WHEN precio_unitario !~ '^[0-9]+\.[0-9]{2}$' THEN 'precio sin formato euros.centimos'
            ELSE 'descuento sin formato euros.centimos' END AS motivo
FROM read_parquet('lake/raw/ficheros/lineas_pedido/*/*.parquet') AS r
WHERE (cantidad !~ '^[0-9]+$'
   OR precio_unitario !~ '^[0-9]+\.[0-9]{2}$'
   OR descuento !~ '^[0-9]+\.[0-9]{2}$')
  -- una línea con una copia válida en otro fichero no se rechaza
  AND NOT EXISTS (SELECT 1 FROM silver.lineas_pedido AS s
                  WHERE s.pedido_id = r.pedido_id::BIGINT AND s.linea = r.linea::SMALLINT);
