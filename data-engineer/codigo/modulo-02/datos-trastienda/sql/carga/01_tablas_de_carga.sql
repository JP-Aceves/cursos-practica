-- Tablas de carga: una columna por columna del CSV, todas de texto.
DROP TABLE IF EXISTS stg_pedidos, stg_lineas;

CREATE TABLE stg_pedidos (
    pedido_id      text,
    cliente_id     text,
    tienda_id      text,
    canal          text,
    estado         text,
    creado_en      text,
    actualizado_en text
);

CREATE TABLE stg_lineas (
    pedido_id       text,
    linea           text,
    producto_id     text,
    cantidad        text,
    precio_unitario text,
    descuento       text
);
