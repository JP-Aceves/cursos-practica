-- Usuarios, sesiones opacas y dueño de cada compra.
-- La contraseña nunca se guarda: solo la cadena que produce Argon2id (algoritmo, coste, sal y huella).
CREATE TABLE usuarios (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  email text NOT NULL UNIQUE CHECK (email = lower(email) AND length(email) BETWEEN 3 AND 254),
  password_hash text NOT NULL,
  rol text NOT NULL DEFAULT 'usuario' CHECK (rol IN ('usuario', 'admin')),
  creado_en timestamptz NOT NULL DEFAULT now()
);

-- La cookie lleva «id.secreto». Aquí solo está el SHA-256 del secreto: quien lea la tabla no puede usar ninguna sesión.
CREATE TABLE sesiones (
  id text PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  secreto_hash bytea NOT NULL,
  creada_en timestamptz NOT NULL DEFAULT now(),
  expira_en timestamptz NOT NULL,
  ultimo_uso timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sesiones_usuario_idx ON sesiones (usuario_id);

-- Las compras anteriores no tienen dueño: ningún usuario las ve. Las nuevas siempre lo llevan.
ALTER TABLE compras ADD COLUMN usuario_id uuid REFERENCES usuarios (id);
-- La clave de idempotencia ya no es global: dos usuarios pueden elegir la misma sin verse.
ALTER TABLE compras DROP CONSTRAINT compras_clave_key;
ALTER TABLE compras ADD CONSTRAINT compras_usuario_clave_unica UNIQUE (usuario_id, clave);
CREATE INDEX compras_usuario_idx ON compras (usuario_id, creada_en DESC, id);
