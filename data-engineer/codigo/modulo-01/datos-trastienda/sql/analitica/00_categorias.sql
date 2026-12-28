-- El árbol de categorías, copiado del origen tal cual (con su ciclo).
CREATE TABLE IF NOT EXISTS categorias (
    categoria_id       integer,
    nombre             text,
    categoria_padre_id integer
);
TRUNCATE categorias;
