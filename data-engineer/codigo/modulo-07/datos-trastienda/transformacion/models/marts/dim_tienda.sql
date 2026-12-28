select
    tienda_id::smallint as tienda_id,
    nombre,
    tipo,
    ciudad,
    abierta_desde
from {{ ref('tiendas') }}
