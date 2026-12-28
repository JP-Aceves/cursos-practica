-- Los pedidos.csv de siete días seguidos, en una tabla de carga de texto.
CREATE TABLE IF NOT EXISTS pedidos_versiones (
    pedido_id      text,
    cliente_id     text,
    tienda_id      text,
    canal          text,
    estado         text,
    creado_en      text,
    actualizado_en text
);
TRUNCATE pedidos_versiones;
\copy pedidos_versiones FROM '/export/2026-10-01/pedidos.csv' WITH (FORMAT csv, HEADER match)
\copy pedidos_versiones FROM '/export/2026-10-02/pedidos.csv' WITH (FORMAT csv, HEADER match)
\copy pedidos_versiones FROM '/export/2026-10-03/pedidos.csv' WITH (FORMAT csv, HEADER match)
\copy pedidos_versiones FROM '/export/2026-10-04/pedidos.csv' WITH (FORMAT csv, HEADER match)
\copy pedidos_versiones FROM '/export/2026-10-05/pedidos.csv' WITH (FORMAT csv, HEADER match)
\copy pedidos_versiones FROM '/export/2026-10-06/pedidos.csv' WITH (FORMAT csv, HEADER match)
\copy pedidos_versiones FROM '/export/2026-10-07/pedidos.csv' WITH (FORMAT csv, HEADER match)
