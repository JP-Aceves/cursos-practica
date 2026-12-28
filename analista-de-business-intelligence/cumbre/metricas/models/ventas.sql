select pedido_id || '-' || linea as venta_id, pedido_id, fecha, tienda_id, producto_clave,
       importe, importe - coste as margen
from bi.hechos_ventas
