# Matriz de bus

| Proceso (grano) | Fecha | Producto | Tienda | Cliente | Propia |
|---|---|---|---|---|---|
| Ventas (una línea de pedido) | sí | sí | sí | sí | estado del pedido |
| Devoluciones (una línea devuelta) | sí | sí | sí | sí | motivo |
| Envíos (un envío de un pedido) | sí, en dos roles (envío y entrega) | no | sí | sí | transportista |

Dimensiones conformadas: `dim_fecha`, `dim_tienda`, `dim_cliente` y `dim_producto`. Solo `fct_lineas_pedido`
está construida; los otros dos procesos están declarados.
