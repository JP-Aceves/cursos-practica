-- Un join normal pierde los pedidos sin tarjeta y no avisa.
set search_path to origen;
select count(*) as pedidos, count(cliente_id) as con_tarjeta,
       round(100.0 * count(*) filter (where cliente_id is null) / count(*), 1) as sin_tarjeta,
       (select count(*) from pedidos join clientes using (cliente_id)) as tras_el_join
from pedidos;
