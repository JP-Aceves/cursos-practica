-- Para GET /eventos?ciudad=: la igualdad primero, después el orden de la lista (fecha, id).
CREATE INDEX eventos_ciudad_fecha_id_idx ON eventos (ciudad, fecha, id);
