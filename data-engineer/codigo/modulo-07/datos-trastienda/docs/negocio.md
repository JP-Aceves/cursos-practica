# Ventas de Trastienda. Qué datos hay, cada cuánto se actualizan y qué significa cada cifra

Para dirección y para quien decide con las cifras de venta. Sin jerga: lo técnico está en `docs/arquitectura.md`.

## Qué datos hay

Los pedidos de la web, de la app y de las 8 tiendas, del 1 de enero de 2025 al 7 de noviembre de 2026 (fecha simulada de Trastienda): 120.995 pedidos y 5.016 clientes. Se ven por día y por tienda. La tienda «web» es la que más vende: 14,2 millones de euros de los 20,4 que suman las ventas.

## Cada cuánto se actualizan

Una vez al día. El día de hoy no está: aparece mañana, cuando se cargan los pedidos de hoy. Un pedido puede cambiar días después (se cancela o se devuelve), así que una cifra de hace menos de dos semanas puede moverse un poco; la de hace más tiempo ya es estable.

## Qué significa cada cifra

| Cifra | Qué cuenta | Qué no cuenta |
|---|---|---|
| Pedidos | Pedidos distintos con al menos una línea ese día en esa tienda | Los cancelados |
| Unidades | Artículos vendidos en esos pedidos | Los cancelados |
| Importe | Cantidad por precio, menos el descuento de la línea, en euros | Los cancelados; **las devoluciones no se restan** |

El importe de 2025 es de 10,5 millones de euros y el de 2026, hasta el 7 de noviembre, de 9,9 millones.

## Qué no se sabe

- **Cuánto se devolvió.** 4.570 pedidos están devueltos y siguen sumando en el importe. Falta restar las devoluciones.
- **Quién compra en tienda.** 7.701 pedidos no llevan cliente, sobre todo los de las tiendas físicas.
- **Costes y márgenes.** Los datos llegan sin ellos: solo hay ventas.
- **2.619 líneas** llegaron con errores (una cantidad escrita con letras, un precio negativo) y se apartaron con su motivo. No entran en ninguna cifra: si fueran válidas, las ventas serían algo mayores.

## Quién puede verlo

Solo el nivel de resumen está abierto: quien analiza lee las ventas por día y tienda, y no ve los datos de clientes (nombre ni correo).

## Uso de asistentes de IA en este proyecto

- **Qué se pide.** Ayuda para escribir y revisar código y la configuración de la infraestructura. Cada pull request dice qué se pidió, qué se cambió y qué se descartó.
- **Qué se comprueba.** Lo que sugiere un asistente se ejecuta antes de aceptarlo: las cargas, dos veces para ver que no duplican; los permisos, con una identidad que debe fallar; la infraestructura, con pruebas sin cuenta. Si un asistente propone aplicar cambios a una nube real, no se aplica nada sin cuenta propia y sin leer antes el plan.
- **Qué datos nunca se pegan.** Nombres, correos, claves de acceso, tokens ni filas reales de clientes. Se pega el esquema, un ejemplo inventado o un recuento.
