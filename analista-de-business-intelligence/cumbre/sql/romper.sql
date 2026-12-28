-- Repite la carga del sábado 14 de noviembre en Zaragoza, como si el proceso se hubiera lanzado dos veces.
set search_path to origen;
insert into pedidos
select pedido_id + 1000000, momento, tienda_id, cliente_id
from pedidos where tienda_id = 3 and momento::date = '2026-11-14';
insert into lineas
select pedido_id + 1000000, linea, producto_id, unidades, precio, descuento
from lineas join pedidos using (pedido_id)
where tienda_id = 3 and momento::date = '2026-11-14' and pedido_id < 1000000;
