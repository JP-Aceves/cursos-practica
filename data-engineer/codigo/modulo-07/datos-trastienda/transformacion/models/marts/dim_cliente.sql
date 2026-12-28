-- SCD tipo 2 con las fechas de la estrella del módulo 02: la primera versión vale desde siempre
-- y valido_hasta es exclusivo. Los miembros -1 y -2 recogen la venta sin cliente y el cliente borrado.
with versiones as (
    select
        dbt_scd_id as cliente_sk,
        cliente_id,
        ciudad,
        codigo_postal,
        case when row_number() over (partition by cliente_id order by dbt_valid_from) = 1
             then date '1900-01-01' else cambiado_el end as valido_desde
    from {{ ref('clientes_historial') }}
)

select
    cliente_sk,
    cliente_id,
    ciudad,
    codigo_postal,
    valido_desde,
    coalesce(lead(valido_desde) over (partition by cliente_id order by valido_desde), date '9999-12-31') as valido_hasta,
    lead(valido_desde) over (partition by cliente_id order by valido_desde) is null as es_actual
from versiones
union all
select '-1', -1, 'Sin cliente', null, date '1900-01-01', date '9999-12-31', true
union all
select '-2', -2, 'Cliente no encontrado', null, date '1900-01-01', date '9999-12-31', true
