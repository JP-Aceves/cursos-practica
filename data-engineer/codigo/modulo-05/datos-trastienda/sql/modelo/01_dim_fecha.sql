-- Una fila por día, del 2025 al 2027. La clave es el día escrito como entero: 20261031.
CREATE OR REPLACE TABLE dim_fecha AS
SELECT strftime(f, '%Y%m%d')::INTEGER AS fecha_sk,
       f::DATE                        AS fecha,
       year(f)                        AS anio,
       quarter(f)                     AS trimestre,
       month(f)                       AS mes,
       ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
        'septiembre', 'octubre', 'noviembre', 'diciembre'][month(f)] AS nombre_mes,
       isodow(f)                      AS dia_semana,
       ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado',
        'domingo'][isodow(f)]         AS nombre_dia,
       isodow(f) >= 6                 AS es_fin_de_semana
FROM generate_series(DATE '2025-01-01', DATE '2027-12-31', INTERVAL 1 DAY) AS t(f);
