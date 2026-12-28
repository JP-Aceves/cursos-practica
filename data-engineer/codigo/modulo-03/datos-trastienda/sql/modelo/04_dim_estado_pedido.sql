-- Dimensión pequeña: el estado del pedido y si cuenta como venta.
CREATE OR REPLACE TABLE dim_estado_pedido AS
SELECT row_number() OVER (ORDER BY estado)::INTEGER AS estado_sk,
       estado,
       estado NOT IN ('pendiente', 'cancelado')     AS cuenta_como_venta
FROM (SELECT DISTINCT estado FROM o_pedidos);
