-- Tablas finales: tipos de verdad, dinero en céntimos y claves.
CREATE TABLE IF NOT EXISTS pedidos (
    pedido_id      bigint    PRIMARY KEY,
    cliente_id     bigint,
    tienda_id      smallint  NOT NULL,
    canal          text      NOT NULL,
    estado         text      NOT NULL,
    creado_en      timestamp NOT NULL,
    actualizado_en timestamp NOT NULL
);

CREATE TABLE IF NOT EXISTS lineas_pedido (
    pedido_id                bigint   NOT NULL,
    linea                    smallint NOT NULL,
    producto_id              integer  NOT NULL,
    cantidad                 integer  NOT NULL,
    precio_unitario_centimos bigint   NOT NULL,
    descuento_centimos       bigint   NOT NULL,
    PRIMARY KEY (pedido_id, linea)
);

-- Lo que no se carga, con el motivo: nada se descarta en silencio.
CREATE TABLE IF NOT EXISTS rechazos_lineas (
    pedido_id       text,
    linea           text,
    producto_id     text,
    cantidad        text,
    precio_unitario text,
    descuento       text,
    motivo          text NOT NULL
);
