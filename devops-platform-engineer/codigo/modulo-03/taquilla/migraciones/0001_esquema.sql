-- Eventos y compras de Taquilla. Las reglas que no deben romperse van aquí, no solo en el código.
CREATE TABLE eventos (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre text NOT NULL CHECK (length(nombre) BETWEEN 1 AND 120),
  lugar text NOT NULL CHECK (length(lugar) BETWEEN 1 AND 120),
  ciudad text NOT NULL CHECK (length(ciudad) BETWEEN 1 AND 80),
  fecha timestamptz NOT NULL,
  aforo integer NOT NULL CHECK (aforo BETWEEN 1 AND 100000),
  precio_centimos integer NOT NULL CHECK (precio_centimos >= 0),
  estado text NOT NULL DEFAULT 'publicado'
    CHECK (estado IN ('publicado', 'cancelado')),
  vendidas integer NOT NULL DEFAULT 0 CHECK (vendidas >= 0),
  CONSTRAINT eventos_vendidas_dentro_del_aforo CHECK (vendidas <= aforo)
);

CREATE TABLE compras (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  evento_id integer NOT NULL REFERENCES eventos (id),
  cantidad integer NOT NULL CHECK (cantidad BETWEEN 1 AND 10),
  email text NOT NULL,
  total_centimos integer NOT NULL CHECK (total_centimos >= 0),
  creada_en timestamptz NOT NULL DEFAULT now(),
  -- UNIQUE: la clave de idempotencia vive con la compra
  clave text NOT NULL UNIQUE,
  huella text NOT NULL
);
