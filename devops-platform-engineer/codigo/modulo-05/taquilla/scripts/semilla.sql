-- Diez eventos de ejemplo. Se aplica con psql después de migrar.
INSERT INTO eventos (nombre, lugar, ciudad, fecha, aforo, precio_centimos, detalles) VALUES
  ('Concierto de otoño',   'Sala Norte',       'Sevilla',  '2026-12-05T20:00:00Z', 200, 2500, '{"idiomas": ["es"], "accesible": true}'),
  ('Teatro: La tempestad', 'Teatro Principal', 'Madrid',   '2026-12-12T19:30:00Z', 150, 1800, '{"idiomas": ["es", "en"], "accesible": true}'),
  ('Charla de cocina',     'Mercado Central',  'Valencia', '2026-12-19T11:00:00Z',  40,    0, '{"idiomas": ["es"]}'),
  ('Festival de jazz',     'Parque Sur',       'Sevilla',  '2027-01-09T18:00:00Z', 500, 3900, '{"edadMinima": 16}'),
  ('Cine al aire libre',   'Plaza Mayor',      'Bilbao',   '2027-01-16T21:00:00Z', 120,  900, '{"accesible": true}'),
  ('Noche de blues',       'Bar Azul',         'Sevilla',  '2027-01-23T21:00:00Z',  80, 1500, '{}'),
  ('Ópera en pantalla',    'Cine Victoria',    'Madrid',   '2027-01-30T19:00:00Z', 220, 1200, '{"idiomas": ["it", "es"], "accesible": true}'),
  ('Mercado de diseño',    'Nave 3',           'Valencia', '2027-02-06T10:00:00Z', 300,  500, '{}'),
  ('Stand-up de invierno', 'Sala Pequeña',     'Bilbao',   '2027-02-13T21:30:00Z',  60, 1600, '{"edadMinima": 18}'),
  ('Recital de piano',     'Auditorio',        'Sevilla',  '2027-02-20T20:00:00Z', 180, 2200, '{"accesible": true}');
