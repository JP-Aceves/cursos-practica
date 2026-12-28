select
    strftime(d, '%Y%m%d')::integer as fecha_sk,
    d::date                        as fecha,
    year(d)::smallint              as anio,
    month(d)::smallint             as mes,
    isodow(d)::smallint            as dia_de_la_semana,
    isodow(d) >= 6                 as es_fin_de_semana
from range(date '2025-01-01', date '2028-01-01', interval 1 day) as t (d)
