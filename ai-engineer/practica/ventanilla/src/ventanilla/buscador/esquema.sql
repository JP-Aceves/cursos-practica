CREATE TABLE IF NOT EXISTS fragmentos (
    id        text PRIMARY KEY,
    documento text NOT NULL,
    titulo    text NOT NULL,
    version   text NOT NULL,
    vigente   boolean NOT NULL,
    seccion   text NOT NULL,
    pagina    integer,
    texto     text NOT NULL,
    fts       tsvector GENERATED ALWAYS AS (
                  to_tsvector('spanish', seccion || ' ' || texto)) STORED
);
CREATE INDEX IF NOT EXISTS fragmentos_fts ON fragmentos USING gin (fts);
