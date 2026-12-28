-- sin-transaccion
-- PostgreSQL no indexa solo las claves foráneas: este índice hace barato contar las compras de un evento.
CREATE INDEX CONCURRENTLY compras_evento_id_idx ON compras (evento_id);
