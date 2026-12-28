-- Una fila por tienda. El canal sale del tipo: «fisica» es el canal «tienda».
CREATE OR REPLACE TABLE dim_tienda AS
SELECT row_number() OVER (ORDER BY tienda_id)::INTEGER AS tienda_sk,
       tienda_id,
       nombre,
       CASE tipo WHEN 'fisica' THEN 'tienda' ELSE tipo END AS canal,
       coalesce(ciudad, 'Venta online')                    AS ciudad,
       abierta_desde
FROM o_tiendas;
