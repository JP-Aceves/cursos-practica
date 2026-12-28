-- Reconciliar la carga con el destino, en los dos sentidos. Cada consulta debe dar cero filas.
\echo Pedidos que estan en la carga y no llegaron
SELECT pedido_id::bigint FROM stg_pedidos
EXCEPT
SELECT pedido_id FROM pedidos;

\echo Pedidos que estan en el destino y no vienen de la carga
SELECT pedido_id FROM pedidos
EXCEPT
SELECT pedido_id::bigint FROM stg_pedidos;

\echo Lineas de la carga que ni llegaron ni se rechazaron
SELECT pedido_id::bigint, linea::smallint FROM stg_lineas
EXCEPT
(SELECT pedido_id, linea FROM lineas_pedido
 UNION
 SELECT pedido_id::bigint, linea::smallint FROM rechazos_lineas);

\echo Lineas del destino o de los rechazos que no vienen de la carga
(SELECT pedido_id, linea FROM lineas_pedido
 UNION ALL
 SELECT pedido_id::bigint, linea::smallint FROM rechazos_lineas)
EXCEPT
SELECT pedido_id::bigint, linea::smallint FROM stg_lineas;
