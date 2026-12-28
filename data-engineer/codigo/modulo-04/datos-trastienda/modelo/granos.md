# Granos

| Tabla de hechos | Una fila es… | Clave | Tipo | Medidas aditivas |
|---|---|---|---|---|
| `fct_lineas_pedido` | una línea de pedido | `pedido_id`, `linea` | transacción | `cantidad`, `descuento_centimos`, `importe_centimos` |
| devoluciones (declarada) | una línea devuelta | `devolucion_id` | transacción | `cantidad`, `importe_centimos` |
| envíos (declarada) | un envío de un pedido | `envio_id` | transacción | `coste_centimos` |

No aditiva: `precio_unitario_centimos` (se guarda y se divide al consultar).
Atributos de `dim_cliente`: `ciudad` y `codigo_postal` en SCD tipo 2; no se copian nombre ni correo.
