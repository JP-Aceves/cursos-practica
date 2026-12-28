-- Contar visitas por evento y día: el mismo resultado con ON CONFLICT y con MERGE.
CREATE TEMP TABLE visitas (evento_id integer, dia date, total integer NOT NULL, PRIMARY KEY (evento_id, dia));

INSERT INTO visitas (evento_id, dia, total) VALUES (1, '2026-11-22', 1)
ON CONFLICT (evento_id, dia) DO UPDATE SET total = visitas.total + EXCLUDED.total
RETURNING evento_id, dia, total;

INSERT INTO visitas (evento_id, dia, total) VALUES (1, '2026-11-22', 1)
ON CONFLICT (evento_id, dia) DO UPDATE SET total = visitas.total + EXCLUDED.total
RETURNING evento_id, dia, total;

INSERT INTO visitas (evento_id, dia, total) VALUES (1, '2026-11-22', 1)
ON CONFLICT (evento_id, dia) DO NOTHING
RETURNING evento_id;

MERGE INTO visitas v
USING (VALUES (1, DATE '2026-11-22', 1), (2, DATE '2026-11-22', 1)) AS nuevas (evento_id, dia, total)
ON v.evento_id = nuevas.evento_id AND v.dia = nuevas.dia
WHEN MATCHED THEN UPDATE SET total = v.total + nuevas.total
WHEN NOT MATCHED THEN INSERT (evento_id, dia, total) VALUES (nuevas.evento_id, nuevas.dia, nuevas.total)
RETURNING merge_action() AS accion, v.evento_id, v.total;
