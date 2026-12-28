-- Skip scan de PostgreSQL 18: el mismo índice (ciudad, fecha) con 5 ciudades y con 50 000.
SELECT setseed(0.42);
CREATE TABLE skip_5 AS
  SELECT 'ciudad-' || (n % 5) AS ciudad, date '2026-01-01' + (random() * 999)::int AS fecha
  FROM generate_series(1, 1000000) n;
CREATE TABLE skip_50000 AS
  SELECT 'ciudad-' || (n % 50000) AS ciudad, date '2026-01-01' + (random() * 999)::int AS fecha
  FROM generate_series(1, 1000000) n;
CREATE INDEX ON skip_5 (ciudad, fecha);
CREATE INDEX ON skip_50000 (ciudad, fecha);
VACUUM ANALYZE skip_5;
VACUUM ANALYZE skip_50000;
