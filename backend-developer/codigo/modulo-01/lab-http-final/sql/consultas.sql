-- Datos de prueba
INSERT INTO productos (nombre, precio) VALUES ('Teclado', 4990), ('Ratón', 1990), ('Cable', 590);
INSERT INTO pedidos (producto_id, cantidad, estado) VALUES (1, 2, 'pagado'), (1, 1, 'pagado'), (2, 3, 'pendiente');

-- 1. LEFT JOIN: todos los productos, con sus pedidos si los tienen.
--    El filtro de estado va en el ON para no perder los productos sin pedidos.
SELECT p.nombre, ped.cantidad
FROM productos AS p
LEFT JOIN pedidos AS ped ON ped.producto_id = p.id AND ped.estado = 'pagado';

-- 2. GROUP BY con HAVING: productos con más de una unidad pagada.
SELECT p.nombre, sum(ped.cantidad) AS unidades
FROM productos AS p
JOIN pedidos AS ped ON ped.producto_id = p.id
WHERE ped.estado = 'pagado'
GROUP BY p.id, p.nombre
HAVING sum(ped.cantidad) > 1;

-- 3. Transacción: pasar a pagado y registrar el pedido, o nada.
BEGIN;
UPDATE pedidos SET estado = 'pagado' WHERE id = 3;
INSERT INTO pedidos (producto_id, cantidad) VALUES (3, 1);
COMMIT;   -- ROLLBACK si algo no cuadra
