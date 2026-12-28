-- Prueba de cero filas: toda línea que llegó en los ficheros está en la tabla de hechos o en las rechazadas.
with llegadas as (
    select count(*) as n
    from (select distinct pedido_id, linea from {{ source('raw', 'ficheros_lineas_pedido') }})
),

contadas as (
    select
        (select count(*) from {{ ref('stg_lineas_pedido') }})
        + (select count(*) from {{ ref('stg_lineas_rechazadas') }}) as n
)

select llegadas.n as llegadas, contadas.n as contadas
from llegadas
cross join contadas
where llegadas.n <> contadas.n
