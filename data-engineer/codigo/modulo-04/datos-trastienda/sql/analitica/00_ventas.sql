-- Ventas por línea de pedido, con el día de Madrid. Se rellena desde el origen.
CREATE TABLE IF NOT EXISTS ventas_linea (
    pedido_id        bigint,
    linea            smallint,
    fecha            date,
    tienda_id        smallint,
    canal            text,
    estado           text,
    producto_id      integer,
    categoria_id     integer,
    importe_centimos bigint
);
