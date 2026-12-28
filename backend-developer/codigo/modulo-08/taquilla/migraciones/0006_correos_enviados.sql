-- La bandeja de salida: una fila por correo enviado, con el id del trabajo como clave.
-- La clave única es lo que hace idempotente al worker: un trabajo repetido no inserta una segunda fila.
CREATE TABLE correos_enviados (
  clave text PRIMARY KEY,
  destinatario text NOT NULL,
  asunto text NOT NULL,
  cuerpo text NOT NULL,
  enviado_en timestamptz NOT NULL DEFAULT now()
);
