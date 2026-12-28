-- SCD tipo 2: una fila por cliente y versión. valido_hasta es exclusivo: el día en que empieza la siguiente.
CREATE SEQUENCE IF NOT EXISTS seq_cliente_sk START 1;
CREATE TABLE IF NOT EXISTS dim_cliente (
    cliente_sk    INTEGER DEFAULT nextval('seq_cliente_sk') PRIMARY KEY,
    cliente_id    BIGINT NOT NULL,
    ciudad        VARCHAR,
    codigo_postal VARCHAR,
    valido_desde  DATE NOT NULL,
    valido_hasta  DATE NOT NULL,
    es_actual     BOOLEAN NOT NULL
);
-- Dos miembros especiales: la venta sin cliente y el cliente que ya no existe en el origen.
INSERT INTO dim_cliente (cliente_sk, cliente_id, ciudad, codigo_postal, valido_desde, valido_hasta, es_actual)
SELECT * FROM (VALUES
    (-1, -1, 'Sin cliente', NULL, DATE '1900-01-01', DATE '9999-12-31', true),
    (-2, -2, 'Cliente no encontrado', NULL, DATE '1900-01-01', DATE '9999-12-31', true)
) AS v(cliente_sk, cliente_id, ciudad, codigo_postal, valido_desde, valido_hasta, es_actual)
WHERE NOT EXISTS (SELECT 1 FROM dim_cliente WHERE cliente_sk = v.cliente_sk);
