-- Lo variable de cada evento (idiomas, accesibilidad, edad mínima) va en jsonb; lo que se filtra a menudo, no.
ALTER TABLE eventos ADD COLUMN detalles jsonb NOT NULL DEFAULT '{}';
CREATE INDEX eventos_detalles_idx ON eventos USING gin (detalles jsonb_path_ops);
