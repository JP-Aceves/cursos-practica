select estado_sk::integer as estado_sk, estado
from (values
    (1, 'pendiente'),
    (2, 'pagado'),
    (3, 'enviado'),
    (4, 'entregado'),
    (5, 'cancelado'),
    (6, 'devuelto')
) as v (estado_sk, estado)
