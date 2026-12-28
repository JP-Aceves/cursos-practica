-- Esquema de «lab-http»: productos y pedidos (SQLite). Precios en céntimos enteros.
PRAGMA foreign_keys = ON;

CREATE TABLE productos (
  id      INTEGER PRIMARY KEY,
  nombre  TEXT NOT NULL,
  precio  INTEGER NOT NULL CHECK (precio >= 0)
);

CREATE TABLE pedidos (
  id           INTEGER PRIMARY KEY,
  producto_id  INTEGER NOT NULL REFERENCES productos(id),
  cantidad     INTEGER NOT NULL CHECK (cantidad > 0),
  estado       TEXT NOT NULL DEFAULT 'pendiente'
);
