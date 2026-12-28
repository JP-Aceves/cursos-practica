CREATE TABLE IF NOT EXISTS solicitudes (
    id          text PRIMARY KEY,
    estudiante  text NOT NULL,
    tramite     text NOT NULL,
    estado      text NOT NULL DEFAULT 'abierta',
    creada      date NOT NULL DEFAULT current_date,
    detalle     text NOT NULL DEFAULT '',
    clave       text UNIQUE
);
CREATE SEQUENCE IF NOT EXISTS solicitudes_num START 101;
