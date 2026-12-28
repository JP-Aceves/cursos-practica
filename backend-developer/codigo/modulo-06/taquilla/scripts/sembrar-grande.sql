-- Un millón de eventos de prueba, repartidos en 5 ciudades y en dos años de fechas. Se usa en una base aparte («grande»).
SELECT setseed(0.42); -- las fechas salen al azar, pero siempre las mismas
INSERT INTO eventos (nombre, lugar, ciudad, fecha, aforo, precio_centimos)
SELECT 'Evento ' || n,
       'Sala ' || (n % 40),
       (ARRAY['Sevilla', 'Madrid', 'Valencia', 'Bilbao', 'Zaragoza'])[1 + n % 5],
       timestamptz '2026-01-01 00:00:00+00' + floor(random() * 63072000) * interval '1 second',
       100 + n % 900,
       500 + n % 4000
FROM generate_series(1, 1000000) AS n;
ANALYZE eventos;

-- Una ciudad rara: 50 eventos entre un millón.
INSERT INTO eventos (nombre, lugar, ciudad, fecha, aforo, precio_centimos)
SELECT 'Cádiz ' || n, 'Sala', 'Cádiz', timestamptz '2026-01-01' + n * interval '13 days', 100, 1000
FROM generate_series(1, 50) AS n;
ANALYZE eventos;
